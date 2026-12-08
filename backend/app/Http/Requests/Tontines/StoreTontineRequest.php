<?php

namespace App\Http\Requests\Tontines;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreTontineRequest extends FormRequest
{
    public function authorize(): bool { return $this->user() !== null; }
    public function rules(): array
    {
        return [
            'name' => ['required','string','max:120'],
            'description' => ['nullable','string','max:2000'],
            'type' => ['required',Rule::in(['rotative','collective','objective'])],
            'contribution_amount' => ['required','integer','min:1'],
            'currency' => ['sometimes','string','size:3',Rule::in(['XOF'])],
            'frequency' => ['required',Rule::in(['daily','weekly','monthly','custom'])],
            'start_date' => ['required','date','after_or_equal:today'],
            'end_date' => ['nullable','date','after:start_date'],
        ];
    }
}
