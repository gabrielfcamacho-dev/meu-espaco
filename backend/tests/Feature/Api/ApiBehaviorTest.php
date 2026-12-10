<?php

namespace Tests\Feature\Api;

use App\Models\Project;
use App\Models\Task;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

/**
 * Regras que valem para a API inteira: escritas só em JSON, banco fora do ar
 * responde 503 e rotas desconhecidas respondem em JSON.
 */
class ApiBehaviorTest extends TestCase
{
    use RefreshDatabase;

    public function test_rejects_create_that_is_not_json(): void
    {
        $project = Project::query()->create(['name' => 'Painel']);

        // Um formulário HTML de outro site chegaria assim.
        $this->post('/api/tasks', ['title' => 'X', 'project_id' => $project->id, 'status' => 'todo'])
            ->assertStatus(415)
            ->assertJsonStructure(['message']);

        $this->assertDatabaseCount('tasks', 0);
    }

    public function test_rejects_status_change_that_is_not_json(): void
    {
        $project = Project::query()->create(['name' => 'Painel']);
        $task = Task::query()->create(['project_id' => $project->id, 'title' => 'X', 'status' => 'todo']);

        $this->patch("/api/tasks/{$task->id}/status", ['status' => 'done'])->assertStatus(415);

        $this->assertSame('todo', $task->fresh()->status);
    }

    public function test_reads_do_not_require_json(): void
    {
        $this->get('/api/projects')->assertOk()->assertJson(['data' => []]);
    }

    public function test_database_error_returns_503(): void
    {
        // Dentro da transação do RefreshDatabase: a tabela volta no fim do teste.
        DB::statement('DROP TABLE projects CASCADE');

        $this->getJson('/api/projects')
            ->assertStatus(503)
            ->assertJsonStructure(['message']);
    }

    public function test_unknown_api_route_returns_json_404(): void
    {
        $this->get('/api/nao-existe')
            ->assertNotFound()
            ->assertHeader('Content-Type', 'application/json')
            ->assertJsonStructure(['message']);
    }

    /**
     * As telas são servidas pelo contêiner web (nginx), não pelo Laravel:
     * fora de /api e /up, o backend não responde nada.
     */
    public function test_backend_does_not_serve_screen_routes(): void
    {
        $this->get('/tasks')->assertNotFound();
        $this->get('/')->assertNotFound();
    }
}
