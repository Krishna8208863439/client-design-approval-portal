<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreDesignRequest extends FormRequest
{
    public function authorize(): bool { return true; }

    public function rules(): array
    {
        return [
            'title'      => 'required|string|min:1|max:200',
            'description' => 'nullable|string|max:1000',
            'project_id' => 'required|exists:projects,id',
            'file'       => 'required|file|mimes:jpg,jpeg,png,gif,webp,pdf|max:20480',
        ];
    }
}
