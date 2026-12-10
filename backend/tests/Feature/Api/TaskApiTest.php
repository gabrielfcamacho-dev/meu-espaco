<?php

namespace Tests\Feature\Api;

use App\Models\Project;
use App\Models\Task;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class TaskApiTest extends TestCase
{
    use RefreshDatabase;

    private Project $project;

    protected function setUp(): void
    {
        parent::setUp();
        Carbon::setTestNow('2026-12-09 10:00:00');
        $this->project = Project::query()->create(['name' => 'Painel', 'color' => 'blue']);
    }

    // --- GET /api/tasks -----------------------------------------------------

    public function test_returns_empty_list_inside_data(): void
    {
        $this->getJson('/api/tasks')
            ->assertOk()
            ->assertExactJson(['data' => []]);
    }

    public function test_lists_tasks_by_status_then_due_date(): void
    {
        $this->task('Concluída', 'done', '2026-12-01');
        $this->task('Andamento', 'progress', '2026-12-20');
        $this->task('A fazer depois', 'todo', '2026-12-15');
        $this->task('A fazer antes', 'todo', '2026-12-10');

        $titles = collect($this->getJson('/api/tasks')->assertOk()->json('data'))->pluck('title');

        $this->assertSame(['A fazer antes', 'A fazer depois', 'Andamento', 'Concluída'], $titles->all());
    }

    public function test_same_due_date_lists_newest_first(): void
    {
        $this->task('Primeira', 'todo', '2026-12-10');
        $this->task('Segunda', 'todo', '2026-12-10');

        $this->getJson('/api/tasks')
            ->assertJsonPath('data.0.title', 'Segunda')
            ->assertJsonPath('data.1.title', 'Primeira');
    }

    public function test_tasks_without_due_date_come_last_in_their_group(): void
    {
        $this->task('Sem prazo', 'todo', null);
        $this->task('Com prazo', 'todo', '2026-12-31');

        $this->getJson('/api/tasks')
            ->assertJsonPath('data.0.title', 'Com prazo')
            ->assertJsonPath('data.1.title', 'Sem prazo')
            ->assertJsonPath('data.1.due_date', null);
    }

    public function test_returns_every_task_field_with_its_project(): void
    {
        $task = Task::query()->create([
            'project_id' => $this->project->id,
            'title' => 'Revisar',
            'status' => 'progress',
            'due_date' => '2026-12-11',
            'assignee_initials' => 'GC',
        ]);

        $this->getJson('/api/tasks')
            ->assertOk()
            ->assertJsonPath('data.0', [
                'id' => $task->id,
                'title' => 'Revisar',
                'status' => 'progress',
                'due_date' => '2026-12-11',
                'assignee_initials' => 'GC',
                'project' => [
                    'id' => $this->project->id,
                    'name' => 'Painel',
                    'description' => null,
                    'status' => 'active',
                    'progress' => 0,
                    'color' => 'blue',
                    'team_initials' => [],
                ],
            ]);
    }

    // --- POST /api/tasks ----------------------------------------------------

    public function test_creates_a_task(): void
    {
        $response = $this->postJson('/api/tasks', [
            'title' => 'Nova',
            'project_id' => $this->project->id,
            'status' => 'progress',
            'due_date' => '2026-12-10',
        ]);

        $response->assertCreated()
            ->assertJsonPath('data.title', 'Nova')
            ->assertJsonPath('data.status', 'progress')
            ->assertJsonPath('data.due_date', '2026-12-10')
            ->assertJsonPath('data.project.id', $this->project->id);

        $this->assertDatabaseHas('tasks', [
            'id' => $response->json('data.id'),
            'title' => 'Nova',
            'project_id' => $this->project->id,
            'status' => 'progress',
        ]);
    }

    public function test_due_date_is_optional(): void
    {
        $this->postJson('/api/tasks', [
            'title' => 'Sem prazo',
            'project_id' => $this->project->id,
            'status' => 'todo',
        ])
            ->assertCreated()
            ->assertJsonPath('data.due_date', null);
    }

    public function test_ignores_fields_outside_the_form(): void
    {
        $this->postJson('/api/tasks', [
            'title' => 'Nova',
            'project_id' => $this->project->id,
            'status' => 'todo',
            'assignee_initials' => 'XX',
        ])->assertCreated();

        $this->assertDatabaseHas('tasks', ['title' => 'Nova', 'assignee_initials' => null]);
    }

    public function test_requires_title_project_and_status(): void
    {
        $this->postJson('/api/tasks', [])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['title', 'project_id', 'status']);

        $this->assertDatabaseCount('tasks', 0);
    }

    /** @return array<string, array{string, mixed}> */
    public static function invalidTaskFields(): array
    {
        return [
            'título vazio' => ['title', ''],
            'título longo' => ['title', str_repeat('a', 256)],
            'projeto inexistente' => ['project_id', 999999],
            'projeto não numérico' => ['project_id', 'abc'],
            'status desconhecido' => ['status', 'archived'],
            'prazo em outro formato' => ['due_date', '10/12/2026'],
            'prazo inexistente' => ['due_date', '2026-02-30'],
        ];
    }

    #[DataProvider('invalidTaskFields')]
    public function test_rejects_invalid_field(string $field, mixed $value): void
    {
        $payload = array_merge([
            'title' => 'Nova',
            'project_id' => $this->project->id,
            'status' => 'todo',
            'due_date' => '2026-12-10',
        ], [$field => $value]);

        $this->postJson('/api/tasks', $payload)
            ->assertUnprocessable()
            ->assertJsonValidationErrors([$field])
            ->assertJsonStructure(['message', 'errors']);

        $this->assertDatabaseCount('tasks', 0);
    }

    // --- PATCH /api/tasks/{id}/status ---------------------------------------

    public function test_updates_task_status(): void
    {
        $task = $this->task('Mover', 'todo');

        foreach (['progress', 'done', 'todo'] as $status) {
            $this->patchJson("/api/tasks/{$task->id}/status", ['status' => $status])
                ->assertOk()
                ->assertJsonPath('data.id', $task->id)
                ->assertJsonPath('data.status', $status)
                ->assertJsonPath('data.project.id', $this->project->id);

            $this->assertSame($status, $task->fresh()->status);
        }
    }

    public function test_status_update_changes_only_the_status(): void
    {
        $task = $this->task('Mover', 'todo', '2026-12-12');

        $this->patchJson("/api/tasks/{$task->id}/status", [
            'status' => 'done',
            'title' => 'Outro título',
            'due_date' => '2027-01-01',
        ])->assertOk();

        $task->refresh();
        $this->assertSame('Mover', $task->title);
        $this->assertSame('2026-12-12', $task->due_date->toDateString());
    }

    public function test_rejects_invalid_status(): void
    {
        $task = $this->task('Mover', 'todo');

        $this->patchJson("/api/tasks/{$task->id}/status", ['status' => 'archived'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['status']);

        $this->patchJson("/api/tasks/{$task->id}/status", [])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['status']);

        $this->assertSame('todo', $task->fresh()->status);
    }

    public function test_unknown_task_returns_404(): void
    {
        $this->patchJson('/api/tasks/999999/status', ['status' => 'done'])
            ->assertNotFound()
            ->assertJsonStructure(['message']);
    }

    // --- Só existe criar e mudar status --------------------------------------

    public function test_tasks_cannot_be_edited_or_deleted(): void
    {
        $task = $this->task('Fixa', 'todo');

        $this->putJson("/api/tasks/{$task->id}", ['title' => 'X'])->assertNotFound();
        $this->patchJson("/api/tasks/{$task->id}", ['title' => 'X'])->assertNotFound();
        $this->deleteJson("/api/tasks/{$task->id}")->assertNotFound();
        $this->putJson("/api/tasks/{$task->id}/status", ['status' => 'done'])->assertMethodNotAllowed();
        $this->deleteJson('/api/tasks')->assertMethodNotAllowed();

        $this->assertSame('Fixa', $task->fresh()->title);
    }

    private function task(string $title, string $status, ?string $dueDate = '2026-12-09'): Task
    {
        return Task::query()->create([
            'project_id' => $this->project->id,
            'title' => $title,
            'status' => $status,
            'due_date' => $dueDate,
        ]);
    }
}
