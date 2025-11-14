import React, { useEffect } from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import IMGlogin from '../../assets/loginpg.png';

const SplashScreen = ({ navigation }) => {
    useEffect(() => {
        const checkToken = async () => {
            const token = await AsyncStorage.getItem('token'); // Replace 'token' with the actual key you're using
            if (token) {
                // If the token exists, navigate to the Home screen
                navigation.navigate('Home');
            } else {
                // If no token, stay on the SplashScreen and show options
            }
        };

        checkToken();
    }, [navigation]);

    return (
        <View style={styles.container}>
            <View style={styles.imageContainer}>
                <Image source={IMGlogin} style={styles.icon} />
            </View>
            <Text style={styles.title}>Halo</Text>
            <Text style={styles.subtitle}>
                Selamat datang di Aplikasi Cek Pajak Kendaraan
            </Text>
            <TouchableOpacity style={styles.loginButton} onPress={() => navigation.navigate('Login')}>
                <Text style={styles.loginButtonText}>Login</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.signUpButton} onPress={() => navigation.navigate('Register')}>
                <Text style={styles.signUpButtonText}>Daftar Akun</Text>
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
    imageContainer: {
        alignItems: 'center',
        marginBottom: 20,
    },
    icon: {
        width: 300,
        height: 300,
        resizeMode: 'contain',
    },
    title: {
        fontSize: 30,
        fontWeight: 'bold',
        color: '#333',
        marginBottom: 10,
    },
    subtitle: {
        fontSize: 16,
        color: '#888',
        textAlign: 'center',
        marginBottom: 40,
    },
    loginButton: {
        width: '80%',
        paddingVertical: 15,
        backgroundColor: '#6C63FF',
        borderRadius: 30,
        alignItems: 'center',
        marginBottom: 10,
    },
    loginButtonText: {
        color: '#FFFFFF',
        fontSize: 18,
        fontWeight: 'bold',
    },
    signUpButton: {
        width: '80%',
        paddingVertical: 15,
        borderColor: '#6C63FF',
        borderWidth: 2,
        borderRadius: 30,
        alignItems: 'center',
    },
    signUpButtonText: {
        color: '#6C63FF',
        fontSize: 18,
        fontWeight: 'bold',
    },
});

export default SplashScreen;
