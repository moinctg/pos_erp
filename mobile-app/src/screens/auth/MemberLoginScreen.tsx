import React, { useState } from 'react'
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ActivityIndicator } from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { memberAPI } from '../../api/client'

export default function MemberLoginScreen({ navigation }: any) {
  const [phone, setPhone] = useState('')
  const [membershipNumber, setMembershipNumber] = useState('')
  const [loading, setLoading] = useState(false)

  const handleLogin = async () => {
    if (!phone || !membershipNumber) { Alert.alert('Error', 'Please fill all fields'); return }
    setLoading(true)
    try {
      const res = await memberAPI.login(phone, membershipNumber)
      await AsyncStorage.setItem('auth_token', res.data.access_token)
      await AsyncStorage.setItem('user_role', 'member')
      await AsyncStorage.setItem('member_data', JSON.stringify(res.data.member))
      navigation.reset({ index: 0, routes: [{ name: 'MemberHome' }] })
    } catch (err: any) {
      Alert.alert('Login Failed', err.response?.data?.detail || 'Invalid credentials')
    }
    setLoading(false)
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Member Login</Text>
      <Text style={styles.subtitle}>Sign in to shop and track orders</Text>
      <TextInput style={styles.input} placeholder="Phone Number" value={phone}
        onChangeText={setPhone} keyboardType="phone-pad" autoCapitalize="none" />
      <TextInput style={styles.input} placeholder="Membership Number" value={membershipNumber}
        onChangeText={setMembershipNumber} autoCapitalize="characters" />
      <TouchableOpacity style={styles.button} onPress={handleLogin} disabled={loading}>
        {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Sign In</Text>}
      </TouchableOpacity>
      <TouchableOpacity onPress={() => navigation.navigate('DeliveryLogin')}>
        <Text style={styles.link}>Delivery Boy? Login here</Text>
      </TouchableOpacity>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: 24, backgroundColor: '#f8fafc' },
  title: { fontSize: 28, fontWeight: 'bold', color: '#1e293b', textAlign: 'center' },
  subtitle: { fontSize: 14, color: '#64748b', textAlign: 'center', marginBottom: 32, marginTop: 4 },
  input: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 12, padding: 14, fontSize: 16, marginBottom: 12 },
  button: { backgroundColor: '#2563eb', borderRadius: 12, padding: 16, alignItems: 'center', marginTop: 8 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  link: { color: '#2563eb', textAlign: 'center', marginTop: 16, fontSize: 14 },
})
