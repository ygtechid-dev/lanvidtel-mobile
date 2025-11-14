import { StyleSheet, View, Alert, TouchableOpacity, Text } from 'react-native';
import React, { useState, useEffect } from 'react';
import { Camera, CameraType } from 'react-native-camera-kit';
import axios from 'axios';

const Cameras = ({ navigation }) => {
  const [isNavigating, setIsNavigating] = useState(false);

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      setIsNavigating(false); // Reset the state when returning to this screen
    });

    return unsubscribe;
  }, [navigation]);

  const handleQR = async (event) => {
    if (isNavigating) return; // Exit if already handling a QR scan
    setIsNavigating(true); // Set to true to prevent multiple executions

    const res = event.nativeEvent.codeStringValue;
    console.log('Scanned QR Code:', res);

    try {
      const response = await axios.get('https://apilantavid.biz.id/v1/voucher/alldata');
      const resVoch = response.data.data;

      const filterVoch = resVoch.filter((e) => e.kode === res && e.status === "sold");

      if (filterVoch.length > 0) {
        console.log('Voucher found:', filterVoch);

        try {
          const patchResponse = await axios.patch(`https://apilantavid.biz.id/v1/voucher/update/${filterVoch[0].id}`, {
            status: "used",
            deviceId: "00000"
          });
          console.log('Patch response:', patchResponse.data);

          navigation.push('Login', {
            datas: res
          });

          alert('Voucher Durasi ' + filterVoch[0].durasi / 60 + ' menit sedang aktif');
          alert('Voucher Berhasil Digunakan');
        } catch (patchError) {
          console.log('Error updating voucher:', patchError.response);
        }

      } else {
        alert('Voucher tidak valid');
      }
    } catch (error) {
      console.error('Error fetching vouchers:', error);
      alert('Terjadi kesalahan saat mengambil data voucher');
    } finally {
      // Delay re-enabling scanning to prevent immediate rescans
      setTimeout(() => setIsNavigating(false), 2000);
    }
  };

  return (
    <View style={styles.container}>
      <Camera
        ref={(ref) => (this.camera = ref)}
        cameraType={CameraType.Front}
        flashMode="auto"
        style={styles.cameraStyle}
        scanBarcode={true}
        onReadCode={(event) => handleQR(event)}
        showFrame={true} // Display frame while scanning
        laserColor="red" // Laser color red
        frameColor="red" // Frame color red
      />

      {/* Tombol Back */}
      <TouchableOpacity
        style={styles.backButton}
        onPress={() => navigation.goBack()}
      >
        <Text style={styles.backButtonText}>Back</Text>
      </TouchableOpacity>
    </View>
  );
};

export default Cameras;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  cameraStyle: {
    height: '100%',
  },
  backButton: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    backgroundColor: '#000',
    paddingVertical: 10,
    paddingHorizontal: 15,
    borderRadius: 10,
    opacity: 0.8,
  },
  backButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
