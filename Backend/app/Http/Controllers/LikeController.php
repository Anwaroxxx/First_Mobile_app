<?php

namespace App\Http\Controllers;

use App\Models\Post;
use Illuminate\Http\Request;

class LikeController extends Controller
{
    public function toggleLike(Request $request, $postId)
    {
        $post = Post::findOrFail($postId);
        $user = $request->user();

        if ($user->likes()->where('post_id', $postId)->exists()) {
            $user->likes()->detach($postId);
            $liked = false;
        } else {
            $user->likes()->attach($postId);
            $liked = true;
        }

        return response()->json([
            'liked' => $liked,
            'likes_count' => $post->likes()->count(),
        ]);
    }
}
