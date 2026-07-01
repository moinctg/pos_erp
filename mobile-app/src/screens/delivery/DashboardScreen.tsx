import React, { useState, useEffect } from 'react'
import { View, Text, FlatList, TouchableOpacity, StyleSheet, ActivityIndicator, Alert } from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { deliveryAPI } from '../../api/client'

export default function DashboardScreen({ navigation }: any) {
  const [available, setAvailable] = useState<any[]>([])
  const [myDeliveries, setMyDeliveries] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => { load() }, [])

  const load = async () => {
    setLoading(true)
    try {
      const [avail, mine] = await Promise.all([deliveryAPI.availableOrders(), deliveryAPI.myDeliveries()])
      setAvailable(avail.data || [])
      setMyDeliveries(mine.data || [])
    } catch { /* ignore */ }
    setLoading(false)
  }

  const acceptOrder = async (orderId: string) => {
    try {
      await deliveryAPI.acceptOrder(orderId)
      Alert.alert('Accepted', 'Delivery assigned to you')
      load()
    } catch (err: any) { Alert.alert('Error', err.response?.data?.detail || 'Failed') }
  }

  const logout = async () => {
    await AsyncStorage.multiRemove(['auth_token', 'user_role'])
    navigation.reset({ index: 0, routes: [{ name: 'DeliveryLogin' }] })
  }

  if (loading) return <View style={styles.container}><ActivityIndicator size="large" color="#2563eb" style={{ marginTop: 40 }} /></View>

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>Delivery Dashboard</Text>
        <TouchableOpacity onPress={logout}><Text style={styles.logout}>Logout</Text></TouchableOpacity>
      </View>

      <Text style={styles.sectionTitle}>Available Orders ({available.length})</Text>
      <FlatList data={available} keyExtractor={o => o.id}
        ListEmptyComponent={<Text style={styles.empty}>No available orders</Text>}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.orderNo}>#{item.order_number}</Text>
            <Text style={styles.customer}>{item.customer_name || 'Guest'} · {item.customer_phone}</Text>
            <Text style={styles.amount}>৳{item.total_amount?.toLocaleString()}</Text>
            <TouchableOpacity style={styles.acceptBtn} onPress={() => acceptOrder(item.id)}>
              <Text style={styles.acceptText}>Accept</Text>
            </TouchableOpacity>
          </View>
        )} />

      <Text style={styles.sectionTitle}>My Deliveries ({myDeliveries.length})</Text>
      <FlatList data={myDeliveries} keyExtractor={o => o.id}
        ListEmptyComponent={<Text style={styles.empty}>No assigned deliveries</Text>}
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.card} onPress={() => navigation.navigate('ActiveDelivery', { order: item })}>
            <Text style={styles.orderNo}>#{item.order_number}</Text>
            <Text style={styles.status}>Status: {item.status}</Text>
          </TouchableOpacity>
        )} />
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc', padding: 12 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  title: { fontSize: 22, fontWeight: 'bold' }, logout: { color: '#ef4444', fontWeight: '600' },
  sectionTitle: { fontSize: 16, fontWeight: '700', marginBottom: 8, marginTop: 8 },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 8 },
  orderNo: { fontWeight: '700', fontSize: 15 }, customer: { fontSize: 13, color: '#64748b', marginTop: 2 },
  amount: { fontSize: 16, fontWeight: 'bold', color: '#2563eb', marginTop: 4 },
  acceptBtn: { backgroundColor: '#22c55e', padding: 10, borderRadius: 8, alignItems: 'center', marginTop: 8 },
  acceptText: { color: '#fff', fontWeight: '600' },
  status: { fontSize: 13, color: '#64748b', marginTop: 2, textTransform: 'capitalize' },
  empty: { textAlign: 'center', color: '#94a3b8', marginTop: 16 },
})
