<?php

namespace Database\Seeders;

use App\Models\AgendaEvent;
use App\Models\NewsSummary;
use App\Models\Project;
use App\Models\Task;
use Carbon\Carbon;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        if (Project::query()->exists()) {
            return;
        }

        $website = Project::query()->create([
            'name' => 'Site pessoal',
            'description' => 'Redesign e desenvolvimento',
            'status' => 'active',
            'progress' => 72,
            'color' => 'violet',
            'team_initials' => ['GC', 'ML', 'AR'],
        ]);
        $identity = Project::query()->create([
            'name' => 'Identidade visual',
            'description' => 'Marca Café Aurora',
            'status' => 'review',
            'progress' => 45,
            'color' => 'orange',
            'team_initials' => ['GC', 'JP'],
        ]);
        $finance = Project::query()->create([
            'name' => 'App financeiro',
            'description' => 'Finanças simples, de verdade',
            'status' => 'planning',
            'progress' => 18,
            'color' => 'green',
            'team_initials' => ['GC', 'RL', 'ML'],
        ]);
        $content = Project::query()->create([
            'name' => 'Conteúdo & blog',
            'description' => 'Conteúdo e comunicação',
            'status' => 'active',
            'progress' => 36,
            'color' => 'blue',
            'team_initials' => ['GC', 'ML'],
        ]);

        $today = today();
        foreach ([
            [$website, 'Finalizar wireframes da página inicial', 'todo', $today, 'GC'],
            [$identity, 'Explorar variações de paleta de cores', 'todo', $today->copy()->addDay(), 'JP'],
            [$content, 'Rascunhar pauta para artigo de dezembro', 'todo', $today->copy()->addDays(3), 'ML'],
            [$finance, 'Mapear fluxo de cadastro de usuário', 'progress', $today, 'RL'],
            [$website, 'Revisar textos da página sobre', 'progress', $today->copy()->addDays(2), 'GC'],
            [$identity, 'Apresentar referências visuais', 'done', $today, 'GC'],
            [$website, 'Organizar arquivos do projeto', 'done', $today, 'AR'],
        ] as [$project, $title, $status, $dueDate, $assignee]) {
            Task::query()->create([
                'project_id' => $project->id,
                'title' => $title,
                'status' => $status,
                'due_date' => $dueDate,
                'assignee_initials' => $assignee,
            ]);
        }

        $start = Carbon::today()->setTime(17, 30);
        AgendaEvent::query()->create([
            'project_id' => $website->id,
            'title' => 'Alinhamento de produto',
            'starts_at' => $start,
            'ends_at' => $start->copy()->addMinutes(30),
            'location' => 'Google Meet',
            'category' => 'work',
            'attendee_initials' => ['ML', 'JP', 'RL'],
        ]);
        AgendaEvent::query()->create([
            'title' => 'Almoço com a Marina',
            'starts_at' => Carbon::today()->setTime(13, 0),
            'ends_at' => Carbon::today()->setTime(14, 0),
            'location' => 'Comum Café',
            'category' => 'personal',
            'attendee_initials' => [],
        ]);
        AgendaEvent::query()->create([
            'project_id' => $identity->id,
            'title' => 'Revisão de identidade visual',
            'starts_at' => Carbon::today()->setTime(18, 30),
            'ends_at' => Carbon::today()->setTime(19, 15),
            'location' => 'Google Meet',
            'category' => 'work',
            'attendee_initials' => ['JP', 'AR'],
        ]);

        foreach ([
            ['IA mais eficiente: novos modelos prometem reduzir custos em até 40%', 'Uma nova geração de modelos menores está chamando atenção por entregar resultados competitivos usando menos recursos.', 'Tecnologia', 'Tech Hoje', 4],
            ['Pequenas empresas lideram crescimento de novos negócios no país', 'O empreendedorismo de pequeno porte ganhou força em diferentes regiões.', 'Negócios', 'Panorama', 3],
            ['As tendências visuais que estão definindo produtos digitais', 'Novas escolhas de tipografia e cor estão influenciando interfaces digitais.', 'Design', 'Ponto Criativo', 5],
        ] as [$title, $summary, $category, $source, $minutes]) {
            NewsSummary::query()->create([
                'title' => $title,
                'summary' => $summary,
                'category' => $category,
                'source' => $source,
                'reading_minutes' => $minutes,
                'published_at' => today()->subDay(),
            ]);
        }
    }
}
