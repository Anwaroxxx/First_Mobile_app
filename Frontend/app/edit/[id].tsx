import { useEffect, useState } from 'react';
import { StyleSheet, TextInput, TouchableOpacity, Image, ScrollView, ActivityIndicator, Alert, View, Text, StatusBar } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { api, BASE_URL } from '@/constants/Api';

export default function EditPostScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [existingImage, setExistingImage] = useState<string | null>(null);
  const [fetching, setFetching] = useState(true);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.get(`/posts/${id}`);
        setTitle(res.data.title);
        setContent(res.data.content);
        if (res.data.image) {
          setExistingImage(`${BASE_URL.replace('/api', '')}/storage/${res.data.image}`);
        }
      } catch {
        Alert.alert('Error', 'Failed to load post.');
        router.back();
      } finally {
        setFetching(false);
      }
    };
    load();
  }, [id]);

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    });
    if (!result.canceled) setImageUri(result.assets[0].uri);
  };

  const submit = async () => {
    if (!title || !content) {
      Alert.alert('Error', 'Title and content are required.');
      return;
    }
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('title', title);
      formData.append('content', content);
      formData.append('_method', 'PUT');
      if (imageUri) {
        // @ts-ignore
        formData.append('image', { uri: imageUri, name: 'photo.jpg', type: 'image/jpeg' });
      }
      await api.post(`/posts/${id}`, formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      Alert.alert('Success', 'Post updated.');
      router.back();
    } catch {
      Alert.alert('Error', 'Failed to update post.');
    } finally {
      setLoading(false);
    }
  };

  if (fetching) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#fff" />
      </View>
    );
  }

  const displayImage = imageUri || existingImage;

  return (
    <View style={styles.wrapper}>
      <StatusBar barStyle="light-content" backgroundColor="#111" />
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <Text style={styles.back}>← Back</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Edit Post</Text>
        </View>

        <TouchableOpacity style={styles.imagePicker} onPress={pickImage}>
          {displayImage ? (
            <Image source={{ uri: displayImage }} style={styles.previewImage} />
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
          onPress={submit}
          disabled={loading}
        >
          {loading ? <ActivityIndicator color="#111" /> : <Text style={styles.buttonText}>Update Post</Text>}
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { flex: 1, backgroundColor: '#111' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#111' },
  container: { padding: 20, paddingBottom: 60 },
  header: { paddingTop: 50, paddingBottom: 28 },
  back: { color: '#888', fontSize: 15, marginBottom: 12 },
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
