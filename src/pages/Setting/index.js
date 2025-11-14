import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { useEffect, useState } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { List, Button, Divider, Text } from 'react-native-paper';
import NetInfo from "@react-native-community/netinfo";
import Fire from '../../config/Fire';


const Setting = ({navigation}) => {
  const [isConnected, setIsConnected] = useState(false);
  const [userData, setUserData] = useState({})
  // Fungsi untuk mengambil data pengguna dari Firebase

  const getUserData =  async() => {
  const uid = await AsyncStorage.getItem('@token')

    const dbRef = Fire.database().ref(`dataUser/${uid}`);
    dbRef.on('value', (snapshot) => {
      const data = snapshot.val();
      if (data) {
        setUserData(data);
        console.log('datad', data);
        
      }
    });
  };


  const [dataUser, setDataUser] = useState('')
  useEffect(async() => {
    const token = await AsyncStorage.getItem('@token')
    setDataUser(token)
    getUserData();

  }, [])

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener(state => {
      setIsConnected(state.isConnected);
    });

    // Check initial connection
    NetInfo.fetch().then(state => {
      setIsConnected(state.isConnected);
    });

    // Cleanup the subscription on unmount
    return () => {
      unsubscribe();
    };
  }, []);


  
  return (
    <>
        {isConnected == false &&
    <View style={{width: '100%', backgroundColor: 'red', height: 50}}>
      <Text style={{color: 'white', marginTop: 14, textAlign: 'center'}}>Tidak ada koneksi. Beberapa fitur dibatasi.</Text>
    </View>
    
    }
    
    <ScrollView contentContainerStyle={styles.container}>
      {/* Header */}
      
  

      {/* Tombol Logout */}
      <Button
        mode="contained"
        onPress={async () => {
          await AsyncStorage.clear()
          navigation.replace('Login')
        }}
        style={styles.logoutButton}
        labelStyle={styles.logoutButtonText}
      >
        Logout
      </Button>
    </ScrollView>
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: '#ffffff',
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  header: {
    marginBottom: 30,
    alignItems: 'center',
  },
  headerText: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#ff6f00',
  },
  listItem: {
    backgroundColor: '#f9f9f9',
    borderRadius: 8,
    paddingHorizontal: 15,
    marginVertical: 8,
   
  },
  title: {
    
    fontSize: 20,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 8,
    color: 'black'
  },
  divider: {
    height: 1,
    backgroundColor: '#dcdcdc',
  },
  logoutButton: {
    marginTop: 30,
    backgroundColor: '#d32f2f',
    borderRadius: 8,
    paddingVertical: 12,
  },
  logoutButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
});

export default Setting;
