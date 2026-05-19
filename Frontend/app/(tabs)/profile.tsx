import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Image, RefreshControl, TextInput, Text, TouchableOpacity, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useFocusEffect, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { api, BASE_URL } from '@/constants/Api';
import { useAuth } from '@/context/AuthContext';
import { IconSymbol } from '@/components/ui/icon-symbol';

type Post = {
  id: number;
  title: string;
  content: string;
  image: string | null;
  likes_count: number;
};

type ProfileStats = {
  posts_count: number;
  followers_count: number;
  following_count: number;
};

export default function MyProfileScreen() {
  const { user, logout, updateUser } = useAuth();
  const router = useRouter();

  const [posts, setPosts] = useState<Post[]>([]);
  const [stats, setStats] = useState<ProfileStats>({ posts_count: 0, followers_count: 0, following_count: 0 });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [nameInput, setNameInput] = useState(user?.name ?? '');
  const [emailInput, setEmailInput] = useState(user?.email ?? '');
  const [avatarUri, setAvatarUri] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) {
      setNameInput(user.name);
      setEmailInput(user.email);
    }
  }, [user]);

  const fetchProfile = useCallback(async () => {
    if (!user) return;
    try {
      const res = await api.get(`/users/${user.id}/profile`);
      setPosts(res.data.posts);
      setStats({
        posts_count: res.data.user.posts_count,
        followers_count: res.data.user.followers_count,
        following_count: res.data.user.following_count,
      });
    } catch (e) {
      console.error('Failed to load profile stats:', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      fetchProfile();
    }, [fetchProfile])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchProfile();
  };

  const handleLogout = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: async () => await logout() },
    ]);
  };

  const pickAvatar = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled) {
      setAvatarUri(result.assets[0].uri);
    }
  };

  const saveProfile = async () => {
    if (!nameInput || !emailInput) {
      Alert.alert('Error', 'Name and email are required.');
      return;
    }

    setSaving(true);
    try {
      const formData = new FormData();
      formData.append('name', nameInput);
      formData.append('email', emailInput);

      if (avatarUri) {
        // @ts-ignore
        formData.append('avatar', {
          uri: avatarUri,
          name: 'avatar.jpg',
          type: 'image/jpeg',
        });
      }

      const response = await api.put('/user', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      updateUser(response.data.user);
      setIsEditing(false);
      setAvatarUri(null);
      Alert.alert('Saved', 'Your profile was updated.');
    } catch (error) {
      console.error(error);
      Alert.alert('Error', 'Could not update profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeletePost = (id: number) => {
    Alert.alert('Delete Post', 'Are you sure you want to delete this post?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.delete(`/posts/${id}`);
            setPosts(prev => prev.filter(post => post.id !== id));
            setStats(prev => ({ ...prev, posts_count: Math.max(0, prev.posts_count - 1) }));
          } catch {
            Alert.alert('Error', 'Failed to delete post.');
          }
        },
      },
    ]);
  };

  if (loading || !user) {
    return (
      <View className="flex-1 items-center justify-center bg-slate-950">
        <ActivityIndicator size="large" color="#fff" />
      </View>
    );
  }

  const avatarUrl = avatarUri
    ? avatarUri
    : user.avatar
    ? `${BASE_URL.replace('/api', '')}/storage/${user.avatar}`
    : null;
  const initials = user.name?.charAt(0).toUpperCase() ?? 'U';

  const renderHeader = () => (
    <View className="px-5 pt-6 pb-4">
      <View className="flex-row items-center justify-between">
        <View>
          <Text className="text-3xl font-bold text-white">Profile</Text>
          <Text className="text-slate-400 mt-1">Manage your public profile and posts.</Text>
        </View>
        <View className="flex-row items-center space-x-2">
          <TouchableOpacity
            onPress={() => {
              setIsEditing(current => !current);
              if (!isEditing) {
                setNameInput(user.name);
                setEmailInput(user.email);
                setAvatarUri(null);
              }
            }}
            className="rounded-full border border-slate-700 bg-slate-900 px-4 py-2"
          >
            <Text className="text-slate-200 font-semibold">{isEditing ? 'Cancel' : 'Edit'}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={handleLogout}
            className="rounded-full border border-rose-600 px-4 py-2"
          >
            <Text className="text-rose-500 font-semibold">Sign Out</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View className="mt-6 flex-row items-center justify-between">
        <TouchableOpacity onPress={pickAvatar} className="rounded-full border border-slate-700 bg-slate-900 p-1">
          {avatarUrl ? (
            <Image
              source={{ uri: avatarUrl }}
              className="h-24 w-24 rounded-full"
            />
          ) : (
            <View className="h-24 w-24 items-center justify-center rounded-full bg-slate-800">
              <Text className="text-3xl font-bold text-white">{initials}</Text>
            </View>
          )}
        </TouchableOpacity>

        <View className="flex-1 ml-4 rounded-3xl border border-slate-800 bg-slate-950 p-4">
          <Text className="text-slate-400 text-xs uppercase">Posts</Text>
          <Text className="text-white text-xl font-semibold">{stats.posts_count}</Text>
        </View>
        <View className="ml-3 rounded-3xl border border-slate-800 bg-slate-950 p-4">
          <Text className="text-slate-400 text-xs uppercase">Followers</Text>
          <Text className="text-white text-xl font-semibold">{stats.followers_count}</Text>
        </View>
        <View className="ml-3 rounded-3xl border border-slate-800 bg-slate-950 p-4">
          <Text className="text-slate-400 text-xs uppercase">Following</Text>
          <Text className="text-white text-xl font-semibold">{stats.following_count}</Text>
        </View>
      </View>

      <View className="mt-5 rounded-3xl border border-slate-800 bg-slate-950 p-4">
        {isEditing ? (
          <>
            <View className="mb-4">
              <Text className="text-slate-400 text-xs uppercase mb-2">Name</Text>
              <TextInput
                value={nameInput}
                onChangeText={setNameInput}
                className="rounded-2xl border border-slate-800 bg-slate-900 px-4 py-3 text-white"
                placeholder="Name"
                placeholderTextColor="#64748b"
              />
            </View>
            <View className="mb-4">
              <Text className="text-slate-400 text-xs uppercase mb-2">Email</Text>
              <TextInput
                value={emailInput}
                onChangeText={setEmailInput}
                autoCapitalize="none"
                keyboardType="email-address"
                className="rounded-2xl border border-slate-800 bg-slate-900 px-4 py-3 text-white"
                placeholder="Email"
                placeholderTextColor="#64748b"
              />
            </View>
            <TouchableOpacity
              onPress={saveProfile}
              disabled={saving}
              className="mt-2 rounded-2xl bg-white px-5 py-3 items-center"
            >
              {saving ? (
                <ActivityIndicator color="#111" />
              ) : (
                <Text className="text-black font-semibold">Save profile</Text>
              )}
            </TouchableOpacity>
          </>
        ) : (
          <>
            <Text className="text-white text-xl font-semibold">{user.name}</Text>
            <Text className="text-slate-400 mt-1">{user.email}</Text>
          </>
        )}
      </View>

      <View className="mt-6 border-b border-slate-800 pb-3">
        <Text className="text-slate-400 text-xs uppercase tracking-wide">My posts</Text>
      </View>
    </View>
  );

  const renderItem = ({ item }: { item: Post }) => {
    const imageUrl = item.image
      ? `${BASE_URL.replace('/api', '')}/storage/${item.image}`
      : null;

    return (
      <View className="mb-4 overflow-hidden rounded-3xl border border-slate-800 bg-slate-950">
        {imageUrl ? (
          <Image source={{ uri: imageUrl }} className="h-56 w-full" />
        ) : null}
        <View className="p-4">
          <Text className="text-white text-lg font-semibold">{item.title}</Text>
          <Text className="mt-2 text-slate-400 leading-6">{item.content}</Text>

          <View className="mt-4 flex-row items-center justify-between">
            <View className="flex-row items-center space-x-2">
              <IconSymbol size={18} name="heart.fill" color="#ea580c" />
              <Text className="text-slate-400">{item.likes_count} likes</Text>
            </View>
            <View className="flex-row space-x-2">
              <TouchableOpacity
                onPress={() => router.push(`/edit/${item.id}`)}
                className="rounded-2xl border border-slate-800 bg-slate-900 p-3"
              >
                <IconSymbol size={16} name="pencil" color="#9ca3af" />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => handleDeletePost(item.id)}
                className="rounded-2xl border border-slate-800 bg-slate-900 p-3"
              >
                <IconSymbol size={16} name="trash.fill" color="#f87171" />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </View>
    );
  };

  return (
    <View className="flex-1 bg-slate-950">
      <StatusBar style="light" />
      <FlatList
        data={posts}
        keyExtractor={item => item.id.toString()}
        ListHeaderComponent={renderHeader}
        renderItem={renderItem}
        className="px-5 pt-2"
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#fff" />}
        ListEmptyComponent={
          <View className="mt-12 items-center">
            <Text className="text-slate-500">You have not posted anything yet.</Text>
          </View>
        }
      />
    </View>
  );
}

