import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, Button, Alert, Image, TouchableOpacity, ActivityIndicator } from 'react-native';
import Fire from '../../config/Fire';
import MainLogo from '../../assets/harumpeduli.jpeg';

const ContinueRegister = ({ navigation, route }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);

const {nomorHandphone} = route.params;



  const handleRegister = () => {
    setLoading(true)
    if (!name && !password) {
      Alert.alert('Lengkapi Form');
      return;
    }
    Fire.auth().createUserWithEmailAndPassword(email, password)
      .then((userCredential) => {
        const user = userCredential.user;
        Fire.database().ref('dataUser/' + user.uid).set({
          name,
          email,
          nomorHandphone,
          lokasiDefault: 'Kota Jakarta'
        });
    setLoading(false)

        Alert.alert('Registrasi Sukses', `Selamat Datang, ${name}`);
        navigation.navigate('Login'); // Redirect to login after registration
      })
      .catch((error) => {
    setLoading(false)

        Alert.alert('Registration Error', error.message);
      });
  };

  return (
    <View style={styles.container}>
      <Image source={MainLogo} style={styles.logo} />
      <Text style={styles.title}>Register</Text>
      <TextInput
        style={styles.input}
        placeholder="Name"
        value={name}
        onChangeText={setName}
      />
  
      <TextInput
        style={styles.input}
        placeholder="Email"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
      />
      <TextInput
        style={styles.input}
        placeholder="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
      />

      {loading ?
    <ActivityIndicator size="large" color="black" /> :
    <TouchableOpacity
    style={styles.button}
    onPress={handleRegister}
  >
    <Text style={styles.buttonText}>Register</Text>
  </TouchableOpacity>
    }
     
      <Text
        style={styles.link}
        onPress={() => navigation.navigate('Login')}
      >
        Already have an account? Login here
      </Text>
    </View>
  );
};

export default ContinueRegister;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
    backgroundColor: '#f8f9fa',
  },
  logo: {
    width: 130,
    height: 70,
    marginTop: 10,
    alignSelf: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 26,
    textAlign: 'center',
    marginBottom: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ced4da',
    padding: 10,
    marginVertical: 10,
    borderRadius: 8,
    backgroundColor: '#ffffff',
  },
  button: {
    backgroundColor: '#005B8F',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginVertical: 10,
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  link: {
    marginTop: 15,
    textAlign: 'center',
    color: '#005B8F',
    fontWeight: '600',
  },
  successContainer: {
    padding: 15,
    marginVertical: 10,
    backgroundColor: '#d4edda',
    borderRadius: 8,
    alignItems: 'center',
  },
  successText: {
    color: '#155724',
    fontSize: 16,
    fontWeight: '600',
  },
});
