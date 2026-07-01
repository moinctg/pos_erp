import React, { useState, useEffect } from 'react'
import { View, Text, FlatList, StyleSheet, ActivityIndicator } from 'react-native'
import { storeAPI } from '../../api/client'

const statusColors: Record<string, string> = { pending: '#f59e0b', confirmed: '#3b82f6', delivering: '#8b5cf6', delivered: '#22c55e', cancelled: '#ef4444' }

export default function OrdersScreen() {
  const [orders, setOrders] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  useEffect(() => { storeAPI.orders.list({ limit: 20 }).then(r => setOrders(r.data)).catch(() => {}).finally(() => setLoading(false)) }, [])

  return (
    <View style={styles.container}>
      {loading ? <ActivityIndicator size="large" color="#2563eb" style={{ marginTop: 40 }} />
        : <FlatList data={orders} keyExtractor={o => o.id}
            ListEmptyComponent={<Text style={{ textAlign: 'center', color: '#94a3b8', marginTop: 40 }}>No orders</Text>}
            renderItem={({ item }) => (
              <View style={styles.card}>
                <View style={styles.header}>
                  <Text style={styles.orderNo}>{item.order_number}</Text>
                  <Text style={[styles.status, { color: statusColors[item.status] || '#64748b' }]}>{item.status}</Text>
                </View>
                {item.items?.slice(0, 2).map((i: any) => (
                  <Text key={i.id} style={styles.item}>{i.quantity}× {i.product_name}</Text>
                ))}
                <Text style={styles.total}>৳{item.total_amount?.toLocaleString()}</Text>
              </View>
            )} />}
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc', padding: 12 },
  card: { backgroundColor: '#fff', borderRadius: 16, padding: 16, marginBottom: 12 },
  header: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  orderNo: { fontWeight: '700', fontSize: 14 }, status: { fontSize: 12, fontWeight: '600', textTransform: 'capitalize' },
  item: { fontSize: 13, color: '#64748b', marginBottom: 2 },
  total: { fontWeight: 'bold', fontSize: 16, color: '#2563eb', marginTop: 8, textAlign: 'right' },
})
