<?php

namespace Tests\Feature\Api;

use App\Models\NewsSummary;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class NewsApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Carbon::setTestNow('2026-12-09 10:00:00');
    }

    public function test_returns_empty_list_inside_data(): void
    {
        $this->getJson('/api/news')
            ->assertOk()
            ->assertExactJson(['data' => []]);
    }

    public function test_defaults_to_yesterday(): void
    {
        $this->news('Anteontem', '2026-12-07');
        $this->news('Ontem', '2026-12-08');
        $this->news('Hoje', '2026-12-09');

        $this->assertSame(['Ontem'], $this->titles('/api/news'));
    }

    public function test_filters_by_date(): void
    {
        $this->news('Ontem', '2026-12-08');
        $this->news('Hoje', '2026-12-09');

        $this->assertSame(['Hoje'], $this->titles('/api/news?date=2026-12-09'));
    }

    public function test_newest_first_and_respects_limit(): void
    {
        foreach (['A', 'B', 'C'] as $title) {
            $this->news($title, '2026-12-08');
        }

        $this->assertSame(['C', 'B', 'A'], $this->titles('/api/news'));
        $this->assertSame(['C', 'B'], $this->titles('/api/news?limit=2'));
    }

    public function test_returns_every_news_field(): void
    {
        $news = NewsSummary::query()->create([
            'title' => 'Manchete',
            'summary' => 'Resumo da notícia',
            'category' => 'Tecnologia',
            'source' => 'Fonte',
            'reading_minutes' => 4,
            'published_at' => '2026-12-08',
            'url' => 'https://example.com/noticia',
        ]);

        $this->getJson('/api/news')
            ->assertOk()
            ->assertExactJson(['data' => [[
                'id' => $news->id,
                'title' => 'Manchete',
                'summary' => 'Resumo da notícia',
                'category' => 'Tecnologia',
                'source' => 'Fonte',
                'reading_minutes' => 4,
                'published_at' => '2026-12-08',
                'url' => 'https://example.com/noticia',
            ]]]);
    }

    /** @return array<string, array{string, string}> */
    public static function invalidQueries(): array
    {
        return [
            'data em outro formato' => ['date=08/12/2026', 'date'],
            'limite zero' => ['limit=0', 'limit'],
            'limite acima de 100' => ['limit=101', 'limit'],
            'limite não numérico' => ['limit=muitos', 'limit'],
        ];
    }

    #[DataProvider('invalidQueries')]
    public function test_rejects_invalid_query(string $query, string $field): void
    {
        $this->getJson("/api/news?{$query}")
            ->assertUnprocessable()
            ->assertJsonValidationErrors([$field]);
    }

    /** @return list<string> */
    private function titles(string $uri): array
    {
        return collect($this->getJson($uri)->assertOk()->json('data'))->pluck('title')->all();
    }

    private function news(string $title, string $date): void
    {
        NewsSummary::query()->create([
            'title' => $title,
            'summary' => 'Resumo',
            'category' => 'Tecnologia',
            'source' => 'Fonte',
            'published_at' => $date,
        ]);
    }
}
