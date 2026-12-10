<?php

namespace Tests\Feature\Api;

use App\Models\Project;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ProjectApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_returns_empty_list_inside_data(): void
    {
        $this->getJson('/api/projects')
            ->assertOk()
            ->assertExactJson(['data' => []]);
    }

    public function test_lists_projects_ordered_by_name(): void
    {
        Project::query()->create(['name' => 'Zeta']);
        Project::query()->create(['name' => 'Alfa']);
        Project::query()->create(['name' => 'Meio']);

        $names = collect($this->getJson('/api/projects')->assertOk()->json('data'))->pluck('name');

        $this->assertSame(['Alfa', 'Meio', 'Zeta'], $names->all());
    }

    public function test_returns_every_project_field(): void
    {
        $project = Project::query()->create([
            'name' => 'Painel',
            'description' => 'Tela inicial diária',
            'status' => 'review',
            'progress' => 75,
            'color' => 'green',
            'team_initials' => ['AB', 'CD'],
        ]);

        $this->getJson('/api/projects')
            ->assertOk()
            ->assertExactJson(['data' => [[
                'id' => $project->id,
                'name' => 'Painel',
                'description' => 'Tela inicial diária',
                'status' => 'review',
                'progress' => 75,
                'color' => 'green',
                'team_initials' => ['AB', 'CD'],
            ]]]);
    }

    public function test_applies_database_defaults(): void
    {
        Project::query()->create(['name' => 'Novo']);

        $this->getJson('/api/projects')
            ->assertOk()
            ->assertJsonPath('data.0.description', null)
            ->assertJsonPath('data.0.status', 'active')
            ->assertJsonPath('data.0.progress', 0)
            ->assertJsonPath('data.0.color', 'violet')
            ->assertJsonPath('data.0.team_initials', []);
    }

    public function test_projects_are_read_only(): void
    {
        $this->postJson('/api/projects', ['name' => 'X'])->assertMethodNotAllowed();

        $this->assertDatabaseCount('projects', 0);
    }
}
