import React, { useState } from 'react'
import { View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native'
import { deliveryAPI } from '../../api/client'

export default function ActiveDeliveryScreen({ route, navigation }: any) {
  const order = route.params?.order
  const [status, setStatus] = useState(order?.status || 'packing')

  const statusFlow = ['packing', 'delivering', 'delivered']
  const currentIdx = statusFlow.indexOf(status)

  const advanceStatus = async () => {
    const nextIdx = currentIdx + 1
    if (nextIdx >= statusFlow.length) return
    const nextStatus = statusFlow[nextIdx]
    try {
      await deliveryAPI.updateStatus(order.id, nextStatus)
      setStatus(nextStatus)
      Alert.alert('Updated', `Status changed to ${nextStatus}`)
      if (nextStatus === 'delivered') navigation.goBack()
    } catch (err: any) { Alert.alert('Error', err.response?.data?.detail || 'Failed') }
  }

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.orderNo}>Order #{order?.order_number}</Text>
        <Text style={styles.customer}>{order?.customer_name} · {order?.customer_phone}</Text>
        <Text style={styles.address}>{order?.customer_address || 'Store Pickup'}</Text>
        <Text style={styles.amount}>৳{order?.total_amount?.toLocaleString()}</Text>
      </View>

      <View style={styles.progress}>
        {statusFlow.map((s, i) => (
          <View key={s} style={styles.step}>
            <View style={[styles.dot, i <= currentIdx && styles.dotActive]} />
            <Text style={[styles.stepLabel, i <= currentIdx && styles.stepActive]}>{s}</Text>
            {i < statusFlow.length - 1 && <View style={[styles.line, i < currentIdx && styles.lineActive]} />}
          </View>
        ))}
      </View>

      {currentIdx < statusFlow.length - 1 && (
        <TouchableOpacity style={styles.button} onPress={advanceStatus}>
          <Text style={styles.buttonText}>Mark as {statusFlow[currentIdx + 1]}</Text>
        </TouchableOpacity>
      )}
      {status === 'delivered' && <Text style={styles.completed}>✔ Delivered</Text>}
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc', padding: 12 },
  card: { backgroundColor: '#fff', borderRadius: 16, padding: 20, marginBottom: 20 },
  orderNo: { fontSize: 20, fontWeight: 'bold' }, customer: { fontSize: 15, color: '#64748b', marginTop: 4 },
  address: { fontSize: 14, color: '#94a3b8', marginTop: 2 }, amount: { fontSize: 20, fontWeight: 'bold', color: '#2563eb', marginTop: 8 },
  progress: { flexDirection: 'row', justifyContent: 'center', marginBottom: 24, paddingVertical: 16 },
  step: { alignItems: 'center', flexDirection: 'row' },
  dot: { width: 16, height: 16, borderRadius: 8, backgroundColor: '#e2e8f0' },
  dotActive: { backgroundColor: '#2563eb' },
  line: { width: 40, height: 2, backgroundColor: '#e2e8f0', marginHorizontal: 4 },
  lineActive: { backgroundColor: '#2563eb' },
  stepLabel: { fontSize: 11, color: '#94a3b8', position: 'absolute', top: 22 },
  stepActive: { color: '#2563eb', fontWeight: '600' },
  button: { backgroundColor: '#2563eb', padding: 16, borderRadius: 12, alignItems: 'center' },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  completed: { textAlign: 'center', fontSize: 18, color: '#22c55e', fontWeight: 'bold', marginTop: 16 },
})
