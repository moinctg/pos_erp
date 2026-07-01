import React from 'react'
import { NavigationContainer } from '@react-navigation/native'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import { Home, ShoppingCart, Package, User, Truck } from 'lucide-react-native'

import MemberLoginScreen from '../screens/auth/MemberLoginScreen'
import DeliveryLoginScreen from '../screens/auth/DeliveryLoginScreen'
import HomeScreen from '../screens/member/HomeScreen'
import CartScreen from '../screens/member/CartScreen'
import OrdersScreen from '../screens/member/OrdersScreen'
import AccountScreen from '../screens/member/AccountScreen'
import DashboardScreen from '../screens/delivery/DashboardScreen'
import ActiveDeliveryScreen from '../screens/delivery/ActiveDeliveryScreen'

const Stack = createNativeStackNavigator()
const Tab = createBottomTabNavigator()

function MemberTabs() {
  return (
    <Tab.Navigator screenOptions={{ headerShown: false, tabBarActiveTintColor: '#2563eb', tabBarStyle: { paddingBottom: 8, paddingTop: 8, height: 60 } }}>
      <Tab.Screen name="Home" component={HomeScreen} options={{ tabBarIcon: ({ color }) => <Home color={color} size={22} /> }} />
      <Tab.Screen name="Cart" component={CartScreen} options={{ tabBarIcon: ({ color }) => <ShoppingCart color={color} size={22} /> }} />
      <Tab.Screen name="Orders" component={OrdersScreen} options={{ tabBarIcon: ({ color }) => <Package color={color} size={22} /> }} />
      <Tab.Screen name="Account" component={AccountScreen} options={{ tabBarIcon: ({ color }) => <User color={color} size={22} /> }} />
    </Tab.Navigator>
  )
}

export default function AppNavigator() {
  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="MemberLogin" component={MemberLoginScreen} />
        <Stack.Screen name="DeliveryLogin" component={DeliveryLoginScreen} />
        <Stack.Screen name="MemberHome" component={MemberTabs} />
        <Stack.Screen name="DeliveryDashboard" component={DashboardScreen} />
        <Stack.Screen name="ActiveDelivery" component={ActiveDeliveryScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  )
}
