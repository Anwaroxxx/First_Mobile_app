import React, { useState, useEffect } from 'react';
import { StyleSheet, FlatList, ActivityIndicator, Image, View, Text, StatusBar, RefreshControl, TouchableOpacity, Alert } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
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
  title: string;
  content: string;
  image: string | null;
  likes_count: number;
};

type ProfileUser = {
  id: number;
  name: string;
  email: string;
  avatar: string | null;
  posts_count: number;
  followers_count: number;
  following_count: number;
  is_following: boolean;
};

export default function UserProfileScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { user: currentUser } = useAuth();

  const [profile, setProfile] = useState<ProfileUser | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [followLoading, setFollowLoading] = useState(false);

  const fetchProfile = async () => {
    try {
      const res = await api.get(`/users/${id}/profile`);
      setProfile(res.data.user);
      setPosts(res.data.posts);
    } catch {
      Alert.alert('Error', 'Failed to load user profile.');
      router.back();
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, [id]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchProfile();
  };

  const isOwnProfile = currentUser && String(currentUser.id) === String(id);
  const canToggleFollow = currentUser && !isOwnProfile;

  const handleFollowToggle = async () => {
    if (!profile || !currentUser || isOwnProfile) return;
    setFollowLoading(true);

    // Optimistic UI update
    setProfile(prev => {
      if (!prev) return null;
      return {
        ...prev,
        is_following: !prev.is_following,
        followers_count: prev.is_following ? prev.followers_count - 1 : prev.followers_count + 1,
      };
    });

    try {
      await api.post(`/users/${id}/follow`);
    } catch {
      // Revert if API fails
      fetchProfile();
    } finally {
      setFollowLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#fff" />
      </View>
    );
  }

  const renderHeader = () => {
    if (!profile) return null;
    const avatarUrl = profile.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80';

    return (
      <View style={styles.profileHeader}>
        <View style={styles.avatarRow}>
          <Image source={{ uri: avatarUrl }} style={styles.avatar} />
          <View style={styles.statsContainer}>
            <View style={styles.statBox}>
              <Text style={styles.statValue}>{profile.posts_count}</Text>
              <Text style={styles.statLabel}>Posts</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statValue}>{profile.followers_count}</Text>
              <Text style={styles.statLabel}>Followers</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statValue}>{profile.following_count}</Text>
              <Text style={styles.statLabel}>Following</Text>
            </View>
          </View>
        </View>

        <Text style={styles.name}>{profile.name}</Text>

        {canToggleFollow && (
          <TouchableOpacity 
            style={[
              styles.followBtn, 
              profile.is_following && styles.unfollowBtn,
              followLoading && { opacity: 0.6 }
            ]} 
            onPress={handleFollowToggle}
            disabled={followLoading}
          >
            <Text style={[styles.followBtnText, profile.is_following && styles.unfollowBtnText]}>
              {profile.is_following ? 'Following' : 'Follow'}
            </Text>
          </TouchableOpacity>
        )}

        <View style={styles.sectionDivider}>
          <Text style={styles.sectionTitle}>Posts</Text>
        </View>
      </View>
    );
  };

  const renderItem = ({ item }: { item: Post }) => {
    const imageUrl = item.image
      ? `${BASE_URL.replace('/api', '')}/storage/${item.image}`
      : null;

    return (
      <View style={styles.card}>
        {imageUrl && <Image source={{ uri: imageUrl }} style={styles.cardImage} />}
        <View style={styles.cardBody}>
          <Text style={styles.cardTitle}>{item.title}</Text>
          <Text numberOfLines={3} style={styles.cardContent}>{item.content}</Text>
          
          <View style={styles.cardFooter}>
            <View style={styles.likes}>
              <IconSymbol size={16} name="heart.fill" color="#555" />
              <Text style={styles.likesText}>{item.likes_count} likes</Text>
            </View>
          </View>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#111" />
      <View style={styles.appHeader}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backBtnText}>← Back</Text>
        </TouchableOpacity>
      </View>
      <FlatList
        data={posts}
        keyExtractor={(item) => item.id.toString()}
        ListHeaderComponent={renderHeader}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#fff" />}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyText}>No posts yet.</Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#111' },
  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#111' },
  appHeader: { paddingTop: 56, paddingHorizontal: 20, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: '#222' },
  backBtn: { alignSelf: 'flex-start' },
  backBtnText: { color: '#888', fontSize: 16 },
  list: { paddingBottom: 40 },
  profileHeader: { padding: 20 },
  avatarRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
  avatar: { width: 80, height: 80, borderRadius: 40, borderWidth: 1, borderColor: '#333' },
  statsContainer: { flexDirection: 'row', flex: 1, marginLeft: 20, justifyContent: 'space-around' },
  statBox: { alignItems: 'center' },
  statValue: { color: '#fff', fontSize: 18, fontWeight: '700' },
  statLabel: { color: '#555', fontSize: 12, marginTop: 2 },
  name: { color: '#fff', fontSize: 20, fontWeight: '700' },
  followBtn: { backgroundColor: '#fff', paddingVertical: 12, borderRadius: 8, alignItems: 'center', marginTop: 20 },
  followBtnText: { color: '#111', fontSize: 14, fontWeight: '700' },
  unfollowBtn: { backgroundColor: '#1c1c1c', borderWidth: 1, borderColor: '#2a2a2a' },
  unfollowBtnText: { color: '#fff' },
  sectionDivider: { marginTop: 32, borderBottomWidth: 1, borderBottomColor: '#222', paddingBottom: 12 },
  sectionTitle: { color: '#888', fontSize: 12, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 },
  card: { backgroundColor: '#1c1c1c', borderRadius: 12, marginTop: 16, marginHorizontal: 20, overflow: 'hidden', borderWidth: 1, borderColor: '#2a2a2a' },
  cardImage: { width: '100%', height: 160 },
  cardBody: { padding: 16 },
  cardTitle: { color: '#fff', fontSize: 16, fontWeight: '600', marginBottom: 6 },
  cardContent: { color: '#888', fontSize: 13, lineHeight: 18, marginBottom: 16 },
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  likes: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  likesText: { color: '#555', fontSize: 12, fontWeight: '500' },
  empty: { alignItems: 'center', paddingTop: 40 },
  emptyText: { color: '#444', fontSize: 14 },
});
