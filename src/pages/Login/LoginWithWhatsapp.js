import React, { useState } from 'react';
import { View, StyleSheet, Alert } from 'react-native';
import { TextInput, Button, Card, Title } from 'react-native-paper';
import Fire from '../../config/Fire'; // Pastikan jalur file sesuai dengan konfigurasi Anda
import Icon from 'react-native-vector-icons/MaterialCommunityIcons'; // Pastikan sudah diinstal

const LoginWithWhatsapp = ({ navigation }) => {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otp, setOtp] = useState('');

  const sendOtp = async () => {
    if (!phoneNumber) {
      Alert.alert('Error', 'Masukkan nomor HP Anda');
      return;
    }

    // Validasi format nomor HP
    if (!/^\d{10,15}$/.test(phoneNumber)) {
      Alert.alert('Error', 'Masukkan nomor HP yang valid');
      return;
    }

    try {
      // Cek nomor HP di database Firebase
      const dbRef = Fire.database().ref('dataUser');
      const snapshot = await dbRef.once('value');
      const users = snapshot.val();
      console.log('users', users);

      if (users) {
        const userExists = Object.values(users).some(user => 
          user.nomor === phoneNumber || user.nomorHandphone === phoneNumber || user.whatsapp === phoneNumber
        );

        if (userExists) {
          // Generate OTP 4 angka
          const generatedOtp = Math.floor(1000 + Math.random() * 9000).toString();
          setOtp(generatedOtp);

          // Kirim OTP melalui API Fonnte
          const url = 'https://api.fonnte.com/send';
          const headers = {
            'Authorization': 'fs5Ao3Hys4j1QLLHPiH5',
            'Content-Type': 'application/json',
          };
          const body = JSON.stringify({
            target: phoneNumber,
            message: `${generatedOtp} adalah kode verifikasi anda. Hanya berlaku 5 menit. Demi keamanan jangan bagikan kode ini ke siapapun`,
          });

          const response = await fetch(url, {
            method: 'POST',
            headers: headers,
            body: body,
          });

          if (response.ok) {
            Alert.alert('Sukses', 'Kode OTP telah dikirim ke nomor Anda');
            navigation.navigate('VerifyOTP', {
              phoneNumber,
              generatedOtp,
              user: users,
            });
          } else {
            throw new Error('Gagal mengirim OTP');
          }
        } else {
          Alert.alert('Error', 'Nomor HP tidak ditemukan');
        }
      } else {
        Alert.alert('Error', 'Tidak ada data pengguna');
      }
    } catch (error) {
      Alert.alert('Error', error.message);
      console.error(error);
    }
  };

  return (
    <View style={styles.container}>
      <Card style={styles.card}>
        <Card.Content>
          <Title style={styles.title}>Login dengan WhatsApp</Title>
          <View style={styles.inputContainer}>
            <Icon name="cellphone" size={24} color="#ff6f00" style={styles.icon} />
            <TextInput
              label="Nomor HP"
              value={phoneNumber}
              onChangeText={setPhoneNumber}
              keyboardType="phone-pad"
              style={styles.input}
            />
          </View>
          <Button mode="contained" onPress={sendOtp} style={styles.button}>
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
    backgroundColor: '#e0f7fa',
  },
  card: {
    borderRadius: 12,
    elevation: 5,
    backgroundColor: '#ffffff',
    padding: 10,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#ff6f00',
    textAlign: 'center',
    marginBottom: 20,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
  },
  icon: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  button: {
    backgroundColor: '#ff6f00',
    borderRadius: 8,
    paddingVertical: 10,
    marginTop: 10,
  },
});

export default LoginWithWhatsapp;
