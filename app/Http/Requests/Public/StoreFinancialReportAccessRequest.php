<?php

namespace App\Http\Requests\Public;

use App\Models\FinancialReportAccessRequest;
use Illuminate\Foundation\Http\FormRequest;

class StoreFinancialReportAccessRequest extends FormRequest
{
    public function authorize(): bool
    {
        $user = $this->user();

        return $user ? $user->can('create', FinancialReportAccessRequest::class) : false;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'reason' => ['required', 'string', 'min:10', 'max:1000'],
        ];
    }
}
