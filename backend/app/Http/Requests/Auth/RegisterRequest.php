<?php

namespace App\Http\Requests\Auth;

use Illuminate\Foundation\Http\FormRequest;

class RegisterRequest extends FormRequest
{
    public function authorize(): bool { return true; }
    public function rules(): array
    {
        return [
            'name' => ['required','string','max:120'],
            'phone' => ['required','string','max:25','unique:users,phone'],
            'password' => ['required','string','min:10','confirmed'],
        ];
    }
}
