<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\TaskResource;
use App\Models\Task;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Validation\Rule;

class TaskController extends Controller
{
    private const STATUSES = ['todo', 'progress', 'done'];

    /**
     * Todas as tarefas: primeiro as a fazer, depois em andamento e concluídas,
     * cada grupo por prazo. O filtro "esta semana" da tela Início é feito no
     * front-end, sobre esta mesma lista.
     */
    public function index(): AnonymousResourceCollection
    {
        $tasks = Task::query()
            ->with('project')
            ->orderByRaw("CASE status WHEN 'todo' THEN 0 WHEN 'progress' THEN 1 ELSE 2 END")
            ->orderBy('due_date')
            ->orderByDesc('id')
            ->get();

        return TaskResource::collection($tasks);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'project_id' => ['required', 'integer', 'exists:projects,id'],
            'status' => ['required', Rule::in(self::STATUSES)],
            'due_date' => ['nullable', 'date_format:Y-m-d'],
        ]);

        $task = Task::query()->create($validated)->load('project');

        return (new TaskResource($task))->response()->setStatusCode(201);
    }

    public function updateStatus(Request $request, Task $task): TaskResource
    {
        $validated = $request->validate([
            'status' => ['required', Rule::in(self::STATUSES)],
        ]);

        $task->update($validated);

        return new TaskResource($task->load('project'));
    }
}
