<?php

namespace Tests\Feature\Api;

use App\Models\AgendaEvent;
use App\Models\Project;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class AgendaApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Carbon::setTestNow('2026-12-09 10:00:00'); // horário de São Paulo
    }

    public function test_returns_empty_list_inside_data(): void
    {
        $this->getJson('/api/agenda')
            ->assertOk()
            ->assertExactJson(['data' => []]);
    }

    public function test_defaults_to_today_through_the_next_seven_days(): void
    {
        $this->event('Ontem à noite', '2026-12-08 23:59');
        $this->event('Hoje cedo', '2026-12-09 00:00');
        $this->event('Daqui a 7 dias, fim do dia', '2026-12-16 23:59');
        $this->event('Daqui a 8 dias', '2026-12-17 00:00');

        $this->assertSame(
            ['Hoje cedo', 'Daqui a 7 dias, fim do dia'],
            $this->titles('/api/agenda'),
        );
    }

    public function test_lists_events_by_start_time(): void
    {
        $this->event('Tarde', '2026-12-09 15:00');
        $this->event('Manhã', '2026-12-09 08:00');
        $this->event('Amanhã', '2026-12-10 07:00');

        $this->assertSame(['Manhã', 'Tarde', 'Amanhã'], $this->titles('/api/agenda'));
    }

    public function test_accepts_a_single_day(): void
    {
        $this->event('Hoje', '2026-12-09 15:00');
        $this->event('Amanhã', '2026-12-10 15:00');

        $this->assertSame(['Hoje'], $this->titles('/api/agenda?from=2026-12-09&to=2026-12-09'));
    }

    public function test_only_from_extends_seven_days_from_it(): void
    {
        $this->event('Dentro', '2026-12-27 12:00');
        $this->event('Fora', '2026-12-28 12:00');

        $this->assertSame(['Dentro'], $this->titles('/api/agenda?from=2026-12-20'));
    }

    public function test_compares_dates_in_the_panel_timezone(): void
    {
        // Como os compromissos são inseridos direto no banco: com o fuso explícito.
        // 02:30 em UTC do dia 10 ainda é dia 9 em São Paulo.
        DB::table('agenda_events')->insert([
            'title' => 'Noite',
            'starts_at' => '2026-12-10 02:30:00+00',
            'ends_at' => '2026-12-10 03:30:00+00',
        ]);

        $this->getJson('/api/agenda?from=2026-12-09&to=2026-12-09')
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.starts_at', '2026-12-09T23:30:00-03:00');
    }

    public function test_returns_every_event_field_with_its_project(): void
    {
        $project = Project::query()->create(['name' => 'Painel', 'color' => 'orange']);
        $event = AgendaEvent::query()->create([
            'project_id' => $project->id,
            'title' => 'Reunião',
            'starts_at' => Carbon::parse('2026-12-09 14:00'),
            'ends_at' => Carbon::parse('2026-12-09 15:30'),
            'location' => 'Sala 2',
            'category' => 'work',
            'attendee_initials' => ['AB', 'CD'],
        ]);

        $this->getJson('/api/agenda')
            ->assertOk()
            ->assertJsonPath('data.0.id', $event->id)
            ->assertJsonPath('data.0.title', 'Reunião')
            ->assertJsonPath('data.0.starts_at', '2026-12-09T14:00:00-03:00')
            ->assertJsonPath('data.0.ends_at', '2026-12-09T15:30:00-03:00')
            ->assertJsonPath('data.0.location', 'Sala 2')
            ->assertJsonPath('data.0.category', 'work')
            ->assertJsonPath('data.0.attendee_initials', ['AB', 'CD'])
            ->assertJsonPath('data.0.project.id', $project->id)
            ->assertJsonPath('data.0.project.color', 'orange');
    }

    public function test_event_without_project_has_defaults(): void
    {
        $this->event('Pessoal', '2026-12-09 19:00');

        $this->getJson('/api/agenda')
            ->assertOk()
            ->assertJsonPath('data.0.project', null)
            ->assertJsonPath('data.0.location', null)
            ->assertJsonPath('data.0.category', 'work')
            ->assertJsonPath('data.0.attendee_initials', []);
    }

    /** @return array<string, array{string, string}> */
    public static function invalidRanges(): array
    {
        return [
            'from em outro formato' => ['from=09/12/2026', 'from'],
            'to em outro formato' => ['to=2026-12', 'to'],
            'to antes de from' => ['from=2026-12-10&to=2026-12-09', 'to'],
        ];
    }

    #[DataProvider('invalidRanges')]
    public function test_rejects_invalid_range(string $query, string $field): void
    {
        $this->getJson("/api/agenda?{$query}")
            ->assertUnprocessable()
            ->assertJsonValidationErrors([$field]);
    }

    /** @return list<string> */
    private function titles(string $uri): array
    {
        return collect($this->getJson($uri)->assertOk()->json('data'))->pluck('title')->all();
    }

    private function event(string $title, string $startsAt): void
    {
        AgendaEvent::query()->create([
            'title' => $title,
            'starts_at' => Carbon::parse($startsAt),
            'ends_at' => Carbon::parse($startsAt)->addMinutes(30),
        ]);
    }
}
