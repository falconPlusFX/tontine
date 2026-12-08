<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function register(Request $request)
    {
        $data = $request->validate([
            'name' => ['required','string','max:120'],
            'phone' => ['required','string','max:30','unique:users,phone'],
            'email' => ['nullable','email','max:190','unique:users,email'],
            'password' => ['required','string','min:8','confirmed'],
        ]);
        $user = User::create($data);
        $token = $user->createToken('mobile')->plainTextToken;
        return response()->json(['message' => 'Compte créé.', 'user' => $user, 'token' => $token], 201);
    }

    public function login(Request $request)
    {
        $data = $request->validate(['phone' => ['required','string'], 'password' => ['required','string']]);
        $user = User::where('phone', $data['phone'])->first();
        if (!$user || !Hash::check($data['password'], $user->password)) {
            throw ValidationException::withMessages(['phone' => 'Identifiants incorrects.']);
        }
        return response()->json(['user' => $user, 'token' => $user->createToken('mobile')->plainTextToken]);
    }

    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()?->delete();
        return response()->json(['message' => 'Déconnexion effectuée.']);
    }

    public function me(Request $request) { return response()->json($request->user()); }

    public function updateProfile(Request $request)
    {
        $data = $request->validate([
            'name' => ['sometimes','string','max:120'],
            'email' => ['sometimes','nullable','email','max:190','unique:users,email,'.$request->user()->id],
            'phone' => ['sometimes','string','max:30','unique:users,phone,'.$request->user()->id],
        ]);
        $request->user()->update($data);
        return response()->json($request->user()->fresh());
    }
}
