import { useState } from 'react';
import { ActivityIndicator, Alert, Image, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { api } from '@/constants/Api';

export default function CreatePostScreen() {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 5],
      quality: 0.8,
    });

    if (!result.canceled) {
      setImageUri(result.assets[0].uri);
    }
  };

  const submitPost = async () => {
    if (!title || !content) {
      Alert.alert('Error', 'Title and content are required.');
      return;
    }

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('title', title);
      formData.append('content', content);

      if (imageUri) {
        // @ts-ignore
        formData.append('image', {
          uri: imageUri,
          name: 'photo.jpg',
          type: 'image/jpeg',
        });
      }

      await api.post('/posts', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      Alert.alert('Success', 'Post published.');
      setTitle('');
      setContent('');
      setImageUri(null);
      router.push('/');
    } catch (error) {
      console.error(error);
      Alert.alert('Error', 'Failed to create post.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View className="flex-1 bg-slate-950">
      <StatusBar style="light" />
      <ScrollView className="px-5 pt-12 pb-20" keyboardShouldPersistTaps="handled">
        <Text className="text-3xl font-bold text-white">Create post</Text>
        <Text className="mt-2 text-slate-400">Minimal sharing for your daily stories.</Text>

        <TouchableOpacity
          onPress={pickImage}
          className="mt-8 h-60 w-full items-center justify-center rounded-3xl border border-slate-800 bg-slate-900 overflow-hidden"
        >
          {imageUri ? (
            <Image source={{ uri: imageUri }} className="h-full w-full" />
          ) : (
            <Text className="text-slate-500">Tap to add image (optional)</Text>
          )}
        </TouchableOpacity>

        <Text className="mt-8 text-slate-400 text-xs uppercase tracking-wide">Title</Text>
        <TextInput
          value={title}
          onChangeText={setTitle}
          placeholder="Write a bold title"
          placeholderTextColor="#64748b"
          className="mt-3 rounded-3xl border border-slate-800 bg-slate-900 px-4 py-4 text-white"
        />

        <Text className="mt-6 text-slate-400 text-xs uppercase tracking-wide">Content</Text>
        <TextInput
          value={content}
          onChangeText={setContent}
          placeholder="Share your idea..."
          placeholderTextColor="#64748b"
          multiline
          textAlignVertical="top"
          className="mt-3 h-40 rounded-3xl border border-slate-800 bg-slate-900 px-4 py-4 text-white"
        />

        <TouchableOpacity
          onPress={submitPost}
          disabled={loading}
          className={`mt-8 rounded-3xl px-5 py-4 items-center ${loading ? 'bg-slate-500' : 'bg-white'}`}
        >
          {loading ? (
            <ActivityIndicator color="#111" />
          ) : (
            <Text className="text-base font-semibold text-slate-950">Publish</Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

