import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import Fire from '../../config/Fire'; // Mengimpor Fire dari konfigurasi Firebase.js

const Register = ({navigation}) => {
    const [fullName, setFullName] = useState('');
    const [phoneNumber, setPhoneNumber] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');

    const registerUser = async () => {
        // Validasi input
        if (!fullName || !phoneNumber || !email || !password || !confirmPassword) {
            Alert.alert('Error', 'Please fill all fields');
            return;
        }
        if (password !== confirmPassword) {
            Alert.alert('Error', 'Passwords do not match');
            return;
        }

        try {
            // Registrasi pengguna menggunakan Email dan Password
            const userCredential = await Fire.auth().createUserWithEmailAndPassword(email, password);
            const userId = userCredential.user.uid;

            // Simpan data pengguna tambahan ke Realtime Database
            await Fire.database().ref(`/users/${userId}`).set({
                fullName: fullName,
                phoneNumber: phoneNumber,
                email: email,
            });

            Alert.alert('Berhasil', 'Daftar Akun Berhasil');
            navigation.replace('Login')
        } catch (error) {
            Alert.alert('Registration Error', error.message);
        }
    };

    return (
        <View style={styles.container}>
            <Text style={styles.title}>Daftar Akun</Text>

            <TextInput
                style={styles.input}
                placeholder="Nama Lengkap"
                placeholderTextColor="#888"
                value={fullName}
                onChangeText={setFullName}
            />
            <TextInput
                style={styles.input}
                placeholder="Nomor Handphone"
                placeholderTextColor="#888"
                keyboardType="phone-pad"
                value={phoneNumber}
                onChangeText={setPhoneNumber}
            />
            <TextInput
                style={styles.input}
                placeholder="Email"
                placeholderTextColor="#888"
                keyboardType="email-address"
                value={email}
                onChangeText={setEmail}
            />
            <TextInput
                style={styles.input}
                placeholder="Password"
                placeholderTextColor="#888"
                secureTextEntry
                value={password}
                onChangeText={setPassword}
            />
            <TextInput
                style={styles.input}
                placeholder="Konfirmasi Password"
                placeholderTextColor="#888"
                secureTextEntry
                value={confirmPassword}
                onChangeText={setConfirmPassword}
            />

            <TouchableOpacity style={styles.registerButton} onPress={registerUser}>
                <Text style={styles.registerButtonText}>Register</Text>
            </TouchableOpacity>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#FFFFFF',
        paddingHorizontal: 20,
    },
    title: {
        fontSize: 30,
        fontWeight: 'bold',
        color: '#333',
        marginBottom: 20,
    },
    input: {
        width: '100%',
        paddingVertical: 15,
        paddingHorizontal: 10,
        borderWidth: 1,
        borderColor: '#DDDDDD',
        borderRadius: 8,
        marginBottom: 15,
        fontSize: 16,
    },
    registerButton: {
        width: '80%',
        paddingVertical: 15,
        backgroundColor: '#6C63FF',
        borderRadius: 30,
        alignItems: 'center',
    },
    registerButtonText: {
        color: '#FFFFFF',
        fontSize: 18,
        fontWeight: 'bold',
    },
});

export default Register;
