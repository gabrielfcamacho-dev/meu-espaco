<?php

namespace Tests\Feature\Api;

use Illuminate\Support\Carbon;
use Tests\TestCase;

class ProfileApiTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        Carbon::setTestNow('2026-12-09 10:00:00');
    }

    public function test_returns_profile_inside_data(): void
    {
        config(['dashboard.user_name' => 'Maria da Silva Souza']);

        $this->getJson('/api/me')
            ->assertOk()
            ->assertExactJson(['data' => [
                'name' => 'Maria da Silva Souza',
                'first_name' => 'Maria',
                'initials' => 'MS',
                'today' => '2026-12-09',
                'timezone' => 'America/Sao_Paulo',
            ]]);
    }

    public function test_initials_use_first_and_last_name(): void
    {
        config(['dashboard.user_name' => '  ana   beatriz  ']);

        $this->getJson('/api/me')
            ->assertOk()
            ->assertJsonPath('data.name', 'ana   beatriz')
            ->assertJsonPath('data.first_name', 'ana')
            ->assertJsonPath('data.initials', 'AB');
    }

    public function test_single_name_has_one_initial(): void
    {
        config(['dashboard.user_name' => 'Érica']);

        $this->getJson('/api/me')
            ->assertOk()
            ->assertJsonPath('data.first_name', 'Érica')
            ->assertJsonPath('data.initials', 'É');
    }

    public function test_empty_name_returns_empty_fields(): void
    {
        config(['dashboard.user_name' => '']);

        $this->getJson('/api/me')
            ->assertOk()
            ->assertJsonPath('data.name', '')
            ->assertJsonPath('data.first_name', '')
            ->assertJsonPath('data.initials', '');
    }

    public function test_today_follows_the_panel_timezone(): void
    {
        // 01:00 em UTC ainda é dia 8 em São Paulo (UTC-3).
        Carbon::setTestNow(Carbon::parse('2026-12-09 01:00:00', 'UTC'));

        $this->getJson('/api/me')->assertJsonPath('data.today', '2026-12-08');
    }
}
