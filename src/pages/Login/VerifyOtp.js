import React, { useState } from 'react';
import { View, StyleSheet, Alert } from 'react-native';
import { TextInput, Button, Text, Card } from 'react-native-paper';
import AsyncStorage from '@react-native-async-storage/async-storage'; // Pastikan sudah diinstal
import Fire from '../../config/Fire'; // Pastikan jalur file sesuai dengan konfigurasi Anda

const VerifyOtp = ({ route, navigation }) => {
  const { nomor, generatedOtp, passwords, user } = route.params;
  const [inputOtp, setInputOtp] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    setLoading(true);

    // Temukan user yang cocok dengan nomor telepon yang diinput
    const userData = Object.values(user).find(
      (u) => u.nomor === nomor || u.nomorHandphone === nomor
    );

    if (userData && userData.email) {
      Fire.auth()
        .signInWithEmailAndPassword(userData.email, passwords)
        .then(async (userCredential) => {
          const user = userCredential.user;

          try {
            const userString = JSON.stringify(user);
            await AsyncStorage.setItem('@token', user.uid);
            await AsyncStorage.setItem('@user', userString);

            // Update data di Firebase untuk menyimpan token
            // await Fire.database().ref('dataUser').child(phoneNumber).update({ token: user.uid });

            Alert.alert('Login Success', `Welcome, ${user.email}`);
            setLoading(false);
            navigation.replace('Home');
          } catch (error) {
            setLoading(false);
            Alert.alert('Storage Error', 'Failed to save token');
          }
        })
        .catch((error) => {
          setLoading(false);
          Alert.alert('Login Error', error.message);
        });
    } else {
      setLoading(false);
      Alert.alert('Error', 'Data pengguna tidak ditemukan atau email tidak valid');
    }
  };

  const verifyOtp = () => {
    if (inputOtp === generatedOtp) {
      handleLogin(); // Panggil fungsi login jika OTP cocok
    } else {
      Alert.alert('Error', 'Kode OTP salah');
    }
  };

  return (
    <View style={styles.container}>
      <Card style={styles.card}>
        <Card.Title title="Verifikasi Kode OTP" titleStyle={styles.title} />
        <Card.Content>
          <TextInput
            label="Masukkan Kode OTP"
            value={inputOtp}
            onChangeText={setInputOtp}
            keyboardType="number-pad"
            style={styles.input}
          />
          
          <Button
            mode="contained"
            onPress={verifyOtp}
            style={styles.button}
            loading={loading}
            disabled={loading}
          >
            Verifikasi
          </Button>
        </Card.Content>
      </Card>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
    backgroundColor: '#e9ecef',
  },
  card: {
    borderRadius: 10,
    padding: 20,
    elevation: 5,
    backgroundColor: '#ffffff',
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#ff6f00',
    textAlign: 'center',
    marginBottom: 20,
  },
  input: {
    marginBottom: 15,
    backgroundColor: '#ffffff',
  },
  button: {
    backgroundColor: '#ff6f00',
    borderRadius: 8,
    paddingVertical: 10,
  },
});

export default VerifyOtp;
