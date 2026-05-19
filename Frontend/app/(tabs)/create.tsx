import { useState } from 'react';
import { StyleSheet, TextInput, TouchableOpacity, Image, ScrollView, ActivityIndicator, Alert, View, Text, StatusBar } from 'react-native';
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
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    });
    if (!result.canceled) setImageUri(result.assets[0].uri);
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
        formData.append('image', { uri: imageUri, name: 'photo.jpg', type: 'image/jpeg' });
      }
      await api.post('/posts', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      Alert.alert('Success', 'Post published.');
      setTitle(''); setContent(''); setImageUri(null);
      router.push('/');
    } catch (error) {
      Alert.alert('Error', 'Failed to create post.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.wrapper}>
      <StatusBar barStyle="light-content" backgroundColor="#111" />
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <Text style={styles.headerTitle}>New Post</Text>
        </View>

        <TouchableOpacity style={styles.imagePicker} onPress={pickImage}>
          {imageUri ? (
            <Image source={{ uri: imageUri }} style={styles.previewImage} />
          ) : (
            <Text style={styles.imagePickerText}>Tap to add image (optional)</Text>
          )}
        </TouchableOpacity>

        <Text style={styles.label}>Title</Text>
        <TextInput
          style={styles.input}
          placeholder="Post title"
          placeholderTextColor="#444"
          value={title}
          onChangeText={setTitle}
        />

        <Text style={styles.label}>Content</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          placeholder="Write your post..."
          placeholderTextColor="#444"
          value={content}
          onChangeText={setContent}
          multiline
          textAlignVertical="top"
        />

        <TouchableOpacity
          style={[styles.button, loading && { opacity: 0.6 }]}
          onPress={submitPost}
          disabled={loading}
        >
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Publish</Text>}
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { flex: 1, backgroundColor: '#111' },
  container: { padding: 20, paddingBottom: 60 },
  header: { paddingTop: 50, paddingBottom: 28 },
  headerTitle: { fontSize: 28, fontWeight: '700', color: '#fff' },
  imagePicker: { width: '100%', height: 180, backgroundColor: '#1c1c1c', borderRadius: 12, borderWidth: 1, borderColor: '#2a2a2a', justifyContent: 'center', alignItems: 'center', marginBottom: 24, overflow: 'hidden' },
  imagePickerText: { color: '#555', fontSize: 14 },
  previewImage: { width: '100%', height: '100%' },
  label: { color: '#888', fontSize: 12, fontWeight: '600', marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.5 },
  input: { backgroundColor: '#1c1c1c', borderRadius: 10, padding: 14, fontSize: 15, borderWidth: 1, borderColor: '#2a2a2a', color: '#fff', marginBottom: 20 },
  textArea: { height: 140 },
  button: { backgroundColor: '#fff', padding: 16, borderRadius: 10, alignItems: 'center', marginTop: 8 },
  buttonText: { color: '#111', fontSize: 16, fontWeight: '700' },
});
