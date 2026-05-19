import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Image, RefreshControl, Text, TouchableOpacity, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useFocusEffect, useRouter } from 'expo-router';
import { api, BASE_URL } from '@/constants/Api';
import { useAuth } from '@/context/AuthContext';
import { IconSymbol } from '@/components/ui/icon-symbol';

type Creator = {
  id: number;
  name: string;
  avatar: string | null;
};

type Post = {
  id: number;
  user_id: number;
  title: string;
  content: string;
  image: string | null;
  created_at: string;
  user: Creator;
  likes_count: number;
  is_liked: boolean;
};

export default function FeedScreen() {
  const { user: currentUser } = useAuth();
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const router = useRouter();

  const fetchPosts = async () => {
    try {
      const response = await api.get('/posts');
      setPosts(response.data);
    } catch (error) {
      console.error('Error fetching posts:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchPosts();
    }, [])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchPosts();
  };

  const handleLike = async (postId: number) => {
    setPosts(prev =>
      prev.map(post =>
        post.id === postId
          ? {
              ...post,
              is_liked: !post.is_liked,
              likes_count: post.is_liked ? post.likes_count - 1 : post.likes_count + 1,
            }
          : post
      )
    );

    try {
      await api.post(`/posts/${postId}/like`);
    } catch {
      fetchPosts();
    }
  };

  const handleDelete = (id: number) => {
    Alert.alert('Delete post', 'Are you sure you want to delete this post?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.delete(`/posts/${id}`);
            setPosts(prev => prev.filter(post => post.id !== id));
          } catch {
            Alert.alert('Error', 'Failed to delete post.');
          }
        },
      },
    ]);
  };

  const handleNavigateProfile = (creatorId: number) => {
    if (currentUser && creatorId === currentUser.id) {
      router.push('/(tabs)/profile');
    } else {
      router.push(`/profile/${creatorId}`);
    }
  };

  const profileAvatar = (creator: Creator) =>
    creator.avatar ? `${BASE_URL.replace('/api', '')}/storage/${creator.avatar}` : null;

  const renderItem = ({ item }: { item: Post }) => {
    const imageUrl = item.image ? `${BASE_URL.replace('/api', '')}/storage/${item.image}` : null;
    const avatarUrl = profileAvatar(item.user);
    const initials = item.user.name.charAt(0).toUpperCase();
    const isOwner = currentUser?.id === item.user_id;

    return (
      <View className="mb-4 overflow-hidden rounded-3xl border border-slate-800 bg-slate-950">
        <TouchableOpacity
          className="flex-row items-center border-b border-slate-800 px-4 py-4"
          onPress={() => handleNavigateProfile(item.user.id)}
        >
          {avatarUrl ? (
            <Image source={{ uri: avatarUrl }} className="h-11 w-11 rounded-full border border-slate-800" />
          ) : (
            <View className="h-11 w-11 items-center justify-center rounded-full bg-slate-800 border border-slate-700">
              <Text className="text-white font-semibold">{initials}</Text>
            </View>
          )}
          <View className="ml-3">
            <Text className="text-white font-semibold">{item.user.name}</Text>
            <Text className="text-slate-500 text-xs mt-0.5">
              {new Date(item.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
            </Text>
          </View>
        </TouchableOpacity>

        {imageUrl ? <Image source={{ uri: imageUrl }} className="h-64 w-full" /> : null}

        <View className="p-4">
          <Text className="text-white text-lg font-semibold">{item.title}</Text>
          <Text className="mt-2 text-slate-400 leading-6">{item.content}</Text>

          <View className="mt-4 flex-row items-center justify-between">
            <TouchableOpacity
              onPress={() => handleLike(item.id)}
              className={`rounded-full border px-3 py-2 ${item.is_liked ? 'border-rose-500 bg-rose-950' : 'border-slate-800 bg-slate-900'}`}
            >
              <View className="flex-row items-center space-x-2">
                <IconSymbol size={16} name={item.is_liked ? 'heart.fill' : 'heart'} color={item.is_liked ? '#fb7185' : '#9ca3af'} />
                <Text className={`text-sm font-semibold ${item.is_liked ? 'text-rose-400' : 'text-slate-400'}`}>{item.likes_count}</Text>
              </View>
            </TouchableOpacity>

            {isOwner ? (
              <View className="flex-row space-x-2">
                <TouchableOpacity
                  onPress={() => router.push(`/edit/${item.id}`)}
                  className="rounded-2xl border border-slate-800 bg-slate-900 p-3"
                >
                  <IconSymbol size={16} name="pencil" color="#9ca3af" />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => handleDelete(item.id)}
                  className="rounded-2xl border border-slate-800 bg-slate-900 p-3"
                >
                  <IconSymbol size={16} name="trash.fill" color="#f87171" />
                </TouchableOpacity>
              </View>
            ) : null}
          </View>
        </View>
      </View>
    );
  };

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-slate-950">
        <ActivityIndicator size="large" color="#fff" />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-slate-950">
      <StatusBar style="light" />
      <View className="border-b border-slate-800 px-5 pt-12 pb-4">
        <Text className="text-3xl font-bold text-white">Feed</Text>
        <Text className="text-slate-400 mt-1">Latest stories from your minimal network.</Text>
      </View>
      <FlatList
        data={posts}
        keyExtractor={(item) => item.id.toString()}
        renderItem={renderItem}
        className="px-5 pb-28 pt-4"
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#fff" />}
        ListEmptyComponent={
          <View className="mt-20 items-center">
            <Text className="text-slate-500">No posts yet. Share your first story.</Text>
          </View>
        }
      />
    </View>
  );
}

