import React, { useState, useEffect } from 'react'
import { View, Text, FlatList, StyleSheet, ActivityIndicator, TouchableOpacity } from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { memberAPI } from '../../api/client'

export default function AccountScreen({ navigation }: any) {
  const [member, setMember] = useState<any>(null)
  const [contributions, setContributions] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([memberAPI.profile(), memberAPI.contributions()])
      .then(([p, c]) => { setMember(p.data); setContributions(c.data || []) })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const logout = async () => {
    await AsyncStorage.multiRemove(['auth_token', 'user_role', 'member_data', 'cart'])
    navigation.reset({ index: 0, routes: [{ name: 'MemberLogin' }] })
  }

  if (loading) return <View style={styles.container}><ActivityIndicator size="large" color="#2563eb" style={{ marginTop: 40 }} /></View>

  return (
    <View style={styles.container}>
      <View style={styles.profile}>
        <View style={styles.avatar}><Text style={styles.avatarText}>{member?.full_name?.[0]}</Text></View>
        <Text style={styles.name}>{member?.full_name}</Text>
        <Text style={styles.phone}>{member?.phone} · {member?.membership_number}</Text>
      </View>
      <View style={styles.statsRow}>
        <View style={styles.stat}><Text style={styles.statValue}>৳{(member?.credit_limit || 0).toLocaleString()}</Text><Text style={styles.statLabel}>Credit Limit</Text></View>
        <View style={styles.stat}><Text style={styles.statValue}>{member?.loyalty_points || 0}</Text><Text style={styles.statLabel}>Points</Text></View>
        <View style={styles.stat}><Text style={styles.statValue}>{contributions.length}</Text><Text style={styles.statLabel}>Payments</Text></View>
      </View>
      <Text style={styles.sectionTitle}>Contributions</Text>
      <FlatList data={contributions.slice(0, 10)} keyExtractor={c => c.id}
        renderItem={({ item }) => (
          <View style={styles.contribution}>
            <Text style={styles.contributionMonth}>{item.month}/{item.year}</Text>
            <Text style={styles.contributionAmount}>৳{Number(item.amount).toLocaleString()}</Text>
          </View>
        )} />
      <TouchableOpacity style={styles.logoutBtn} onPress={logout}><Text style={styles.logoutText}>Logout</Text></TouchableOpacity>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc', padding: 12 },
  profile: { alignItems: 'center', padding: 24, backgroundColor: '#fff', borderRadius: 16, marginBottom: 12 },
  avatar: { width: 64, height: 64, borderRadius: 32, backgroundColor: '#2563eb', justifyContent: 'center', alignItems: 'center', marginBottom: 8 },
  avatarText: { color: '#fff', fontSize: 24, fontWeight: 'bold' },
  name: { fontSize: 18, fontWeight: 'bold' }, phone: { fontSize: 13, color: '#64748b', marginTop: 2 },
  statsRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  stat: { flex: 1, backgroundColor: '#fff', borderRadius: 12, padding: 12, alignItems: 'center' },
  statValue: { fontSize: 18, fontWeight: 'bold', color: '#2563eb' }, statLabel: { fontSize: 11, color: '#94a3b8' },
  sectionTitle: { fontSize: 16, fontWeight: '700', marginBottom: 8 },
  contribution: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: '#fff', padding: 12, borderRadius: 8, marginBottom: 4 },
  contributionMonth: { fontSize: 14, color: '#64748b' }, contributionAmount: { fontWeight: '600' },
  logoutBtn: { marginTop: 16, padding: 14, borderRadius: 12, borderWidth: 1, borderColor: '#ef4444', alignItems: 'center' },
  logoutText: { color: '#ef4444', fontWeight: '600' },
})
