import { useCallback, useState } from 'react';
import { StyleSheet, FlatList, ActivityIndicator, Image, View, Text, StatusBar, RefreshControl, TouchableOpacity, Alert } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { api, BASE_URL } from '@/constants/Api';

type Post = {
  id: number;
  title: string;
  content: string;
  image: string | null;
  created_at: string;
};

export default function FeedScreen() {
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

  useFocusEffect(useCallback(() => { fetchPosts(); }, []));

  const onRefresh = () => { setRefreshing(true); fetchPosts(); };

  const handleDelete = (id: number) => {
    Alert.alert('Delete Post', 'Are you sure you want to delete this post?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive',
        onPress: async () => {
          try {
            await api.delete(`/posts/${id}`);
            setPosts(prev => prev.filter(p => p.id !== id));
          } catch {
            Alert.alert('Error', 'Failed to delete post.');
          }
        },
      },
    ]);
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#fff" />
      </View>
    );
  }

  const renderItem = ({ item }: { item: Post }) => {
    const imageUrl = item.image
      ? `${BASE_URL.replace('/api', '')}/storage/${item.image}`
      : null;

    return (
      <View style={styles.card}>
        {imageUrl ? (
          <Image source={{ uri: imageUrl }} style={styles.cardImage} />
        ) : (
          <View style={[styles.cardImage, styles.noImage]}>
            <Text style={styles.noImageText}>No image</Text>
          </View>
        )}
        <View style={styles.cardBody}>
          <Text style={styles.cardTitle}>{item.title}</Text>
          <Text numberOfLines={3} style={styles.cardContent}>{item.content}</Text>
          <View style={styles.actions}>
            <TouchableOpacity
              style={styles.editBtn}
              onPress={() => router.push(`/edit/${item.id}`)}
            >
              <Text style={styles.editBtnText}>Edit</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.deleteBtn}
              onPress={() => handleDelete(item.id)}
            >
              <Text style={styles.deleteBtnText}>Delete</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#111" />
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Feed</Text>
      </View>
      <FlatList
        data={posts}
        keyExtractor={(item) => item.id.toString()}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#fff" />}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyText}>No posts yet. Create one!</Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#111' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#111' },
  header: { paddingTop: 56, paddingHorizontal: 20, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: '#222' },
  headerTitle: { fontSize: 28, fontWeight: '700', color: '#fff' },
  list: { padding: 16, paddingBottom: 40 },
  card: { backgroundColor: '#1c1c1c', borderRadius: 12, marginBottom: 16, overflow: 'hidden', borderWidth: 1, borderColor: '#2a2a2a' },
  cardImage: { width: '100%', height: 180 },
  noImage: { backgroundColor: '#222', justifyContent: 'center', alignItems: 'center' },
  noImageText: { color: '#555', fontSize: 13 },
  cardBody: { padding: 16 },
  cardTitle: { color: '#fff', fontSize: 17, fontWeight: '600', marginBottom: 6 },
  cardContent: { color: '#888', fontSize: 14, lineHeight: 20, marginBottom: 16 },
  actions: { flexDirection: 'row', gap: 10 },
  editBtn: { flex: 1, paddingVertical: 10, borderRadius: 8, borderWidth: 1, borderColor: '#444', alignItems: 'center' },
  editBtnText: { color: '#fff', fontSize: 14, fontWeight: '600' },
  deleteBtn: { flex: 1, paddingVertical: 10, borderRadius: 8, backgroundColor: '#2a1010', borderWidth: 1, borderColor: '#5a2020', alignItems: 'center' },
  deleteBtnText: { color: '#ff5555', fontSize: 14, fontWeight: '600' },
  empty: { flex: 1, alignItems: 'center', paddingTop: 80 },
  emptyText: { color: '#555', fontSize: 15 },
});
