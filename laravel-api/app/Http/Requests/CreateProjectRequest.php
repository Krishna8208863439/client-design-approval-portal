<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class CreateProjectRequest extends FormRequest
{
    public function authorize(): bool { return true; }

    public function rules(): array
    {
        return [
            'name'          => 'required|string|min:2|max:200',
            'description'   => 'nullable|string|max:1000',
            'client_emails'   => 'nullable|array',
            'client_emails.*' => 'email|exists:users,email',
        ];
    }
}
