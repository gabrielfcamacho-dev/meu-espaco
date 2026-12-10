<?php

use App\Http\Controllers\Api\AgendaController;
use App\Http\Controllers\Api\NewsController;
use App\Http\Controllers\Api\ProfileController;
use App\Http\Controllers\Api\ProjectController;
use App\Http\Controllers\Api\TaskController;
use Illuminate\Support\Facades\Route;

Route::get('/me', ProfileController::class)->name('api.me');
Route::get('/projects', [ProjectController::class, 'index'])->name('api.projects.index');
Route::get('/tasks', [TaskController::class, 'index'])->name('api.tasks.index');
Route::post('/tasks', [TaskController::class, 'store'])->name('api.tasks.store');
Route::patch('/tasks/{task}/status', [TaskController::class, 'updateStatus'])->name('api.tasks.update-status');
Route::get('/agenda', [AgendaController::class, 'index'])->name('api.agenda.index');
Route::get('/news', [NewsController::class, 'index'])->name('api.news.index');
