
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React from 'react';
import { StyleSheet } from 'react-native';
import Login from '../pages/Login';

import SplashScreen from '../pages/SplashScreen';

import Cameras from '../pages/Login/Cameras';



// import Login from '../screen/Login';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();



const Router = () => {
  return (
    <Stack.Navigator initialRouteName="Login">
       
       <Stack.Screen
      name="Splash"
      component={SplashScreen}
      options={{headerShown: false}}
    />
    
    
    <Stack.Screen
      name="Login"
      component={Login}
      options={{headerShown: false}}
    />
       <Stack.Screen
      name="Cameras"
      component={Cameras}
      options={{headerShown: false}}
    />
     
    </Stack.Navigator>
  )
}

export default Router

const styles = StyleSheet.create({})