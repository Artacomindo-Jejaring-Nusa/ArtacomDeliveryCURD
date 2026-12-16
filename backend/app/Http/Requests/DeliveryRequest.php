<?php

namespace App\Http\Requests;

use App\Models\Delivery;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Validation\Rule;

class DeliveryRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $trimmed = [];

        foreach (['reference_no', 'project', 'resi_no', 'tujuan', 'keterangan'] as $field) {
            if ($this->has($field) && is_string($this->input($field))) {
                $value = trim($this->input($field));
                $trimmed[$field] = ($field === 'keterangan' && $value === '') ? null : $value;
            }
        }

        if ($this->has('status') && is_string($this->input('status'))) {
            $trimmed['status'] = strtoupper(trim($this->input('status')));
        }

        if ($trimmed !== []) {
            $this->merge($trimmed);
        }
    }

    public function rules(): array
    {
        $deliveryId = $this->route('delivery')?->id ?? $this->route('delivery');

        return [
            'reference_no' => [
                'required',
                'string',
                'max:50',
                Rule::unique('deliveries', 'reference_no')
                    ->whereNull('deleted_at')
                    ->ignore($deliveryId),
            ],
            'project' => ['required', 'string', 'max:100'],
            'resi_no' => ['required', 'string', 'max:100'],
            'estimasi' => ['required', 'date_format:Y-m-d'],
            'tujuan' => ['required', 'string', 'max:150'],
            'status' => ['nullable', Rule::in([Delivery::STATUS_DELIVER, Delivery::STATUS_DELIVERED])],
            'keterangan' => ['nullable', 'string', 'max:500'],
        ];
    }

    public function messages(): array
    {
        return [
            'reference_no.required' => 'No. Referensi wajib diisi.',
            'reference_no.max' => 'No. Referensi maksimal 50 karakter.',
            'reference_no.unique' => 'No. Referensi sudah digunakan.',
            'project.required' => 'Project wajib diisi.',
            'project.max' => 'Project maksimal 100 karakter.',
            'resi_no.required' => 'No. Resi wajib diisi.',
            'resi_no.max' => 'No. Resi maksimal 100 karakter.',
            'estimasi.required' => 'Estimasi wajib diisi.',
            'estimasi.date_format' => 'Format estimasi harus YYYY-MM-DD.',
            'tujuan.required' => 'Tujuan/Kota wajib diisi.',
            'tujuan.max' => 'Tujuan/Kota maksimal 150 karakter.',
            'status.in' => 'Status harus DELIVER atau DELIVERED.',
            'keterangan.max' => 'Keterangan maksimal 500 karakter.',
        ];
    }

    protected function failedValidation(Validator $validator): void
    {
        throw new HttpResponseException(response()->json([
            'message' => 'Data tidak valid.',
            'errors' => $validator->errors()->toArray(),
        ], 422));
    }
}
