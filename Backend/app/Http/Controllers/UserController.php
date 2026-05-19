<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;

class UserController extends Controller
{
    public function profile(Request $request, $id)
    {
        $user = User::withCount(['posts', 'followers', 'following'])->findOrFail($id);
        
        $posts = $user->posts()
            ->with(['user'])
            ->withCount('likes')
            ->orderBy('created_at', 'desc')
            ->get();

        // Check if the authenticated user is following this user
        $isFollowing = false;
        if ($request->user()) {
            $isFollowing = $request->user()->following()->where('following_id', $id)->exists();
        }

        return response()->json([
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'avatar' => $user->avatar,
                'posts_count' => $user->posts_count,
                'followers_count' => $user->followers_count,
                'following_count' => $user->following_count,
                'is_following' => $isFollowing,
            ],
            'posts' => $posts,
        ]);
    }

    public function toggleFollow(Request $request, $id)
    {
        $currentUser = $request->user();
        
        if ($currentUser->id == $id) {
            return response()->json(['error' => 'You cannot follow yourself.'], 400);
        }

        $userToFollow = User::findOrFail($id);

        if ($currentUser->following()->where('following_id', $id)->exists()) {
            $currentUser->following()->detach($id);
            $followed = false;
        } else {
            $currentUser->following()->attach($id);
            $followed = true;
        }

        return response()->json([
            'followed' => $followed,
            'followers_count' => $userToFollow->followers()->count(),
        ]);
    }
}
