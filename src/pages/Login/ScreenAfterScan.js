import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Image, Alert, PermissionsAndroid, DeviceEventEmitter, Linking, ScrollView, TextInput } from 'react-native';
import FloatingBubble, { hideFloatingBubble, initialize, requestPermission, showFloatingBubble } from 'react-native-floating-bubble';
import BackgroundTimer from 'react-native-background-timer';
import NetInfo from '@react-native-community/netinfo';
import { openApp } from '../../nativeModuls/AppLauncher';
import FontAwesomeIcon5 from 'react-native-vector-icons/FontAwesome5'
import IMGmutazam from '../../assets/almutazam.jpeg'
import axios from 'axios';
import { Button, Modal, Portal } from 'react-native-paper';

const ScreenAfterScan = ({route, navigation}) => {

    const dummyQR = "VCH1213131"
  const [phoneNumber, setPhoneNumber] = useState('');
  const [timer, setTimer] = useState(0);
  const [isBubbleVisible, setBubbleVisible] = useState(false);
  const [networkStatus, setNetworkStatus] = useState(null);
  const [finalTimer, setFinalTimer] = useState(null); 
  const [voucherCode, setVoucherCode] = useState(''); // State for voucher code input
  const [visible, setVisible] = useState(false); 
  const [activeVoucher, setActiveVoucher] = useState(false); 
  const [dataVoucher, setDataVoucher] = useState([]); 


  const timerRef = useRef(0); // Ref to track the timer value
  const backgroundTimerRunning = useRef(false); // To track if the timer is already running
  

  console.log('TIMERATAS', timer);
  

  useEffect(() => {
    
    console.log('Updated Timer:', timer);

    // Request permissions and initialize floating bubble
    requestPermission().then(() => console.log("Overlay permission granted")).catch((err) => {
      console.error("Overlay permission denied", err);
      Alert.alert('Permission Denied', 'Overlay permission is required for this feature.');
    });
  
    initialize().then(() => console.log("Floating Bubble Manager Initialized")).catch((err) => console.log("Initialization failed:", err));
  
    const bubblePressListener = DeviceEventEmitter.addListener("floating-bubble-press", () => {
      console.log("Bubble Pressed");
      openApp('com.almutazam');

      if(activeVoucher == false) {
        stopBackgroundTimer();

      }
    });
  
    const bubbleRemoveListener = DeviceEventEmitter.addListener("floating-bubble-remove", async () => {
      console.log("Bubble Removed");
   
      
     
    });

    const unsubscribe = NetInfo.addEventListener(state => {
      console.log('STATUSNETWORK', state);
      
      setNetworkStatus(state.type);
    });
  
    return () => {
      bubblePressListener.remove();
      bubbleRemoveListener.remove();
      hideFloatingBubble();
      BackgroundTimer.stopBackgroundTimer();
      unsubscribe();
    };
  }, []);

  const addDigit = (digit) => setPhoneNumber((prev) => prev + digit);
  const deleteLastDigit = () => setPhoneNumber((prev) => prev.slice(0, -1));

  const openWhatsApp = () => {

    if(networkStatus == "none") {
      alert('Tidak ada Koneksi. Silahkan Hubungi Admin')
    } else {
      const formattedPhoneNumber = phoneNumber.startsWith('0') ? `62${phoneNumber.slice(1)}` : phoneNumber;
      const whatsappUrl = `whatsapp://send?phone=${formattedPhoneNumber}`;
      Linking.openURL(whatsappUrl).then((supported) => {
        if (supported) {
          startBackgroundTimer();
        } else {
          Alert.alert('Error', 'WhatsApp is not installed.');
        }
      }).catch((err) => console.error('Error opening WhatsApp:', err));
    }
   
  };

  const startBackgroundTimer = async () => {
    if (backgroundTimerRunning.current) {
      console.log("Timer is already running");

      return; // Exit if the timer is already running
    }

    try {
      setBubbleVisible(true);
      setTimer(0); // Reset timer for display
      timerRef.current = 0; // Reset ref timer
      backgroundTimerRunning.current = true; // Set the flag indicating timer is running

      await showFloatingBubble(10, 10);
      console.log("Floating Bubble Added");

      // Start the background timer
      BackgroundTimer.runBackgroundTimer(() => {
        timerRef.current += 1; // Increment ref value
        setTimer(timerRef.current); // Update state every second for display
      }, 1000);

      if (timerRef == dataVoucher[0].durasi) {
        // clearInterval(countdown); // Stop the countdown when timer reaches 0
        setActiveVoucher(false); // Deactivate the voucher
        Alert.alert("Durasi voucher anda sudah habis"); // Show alert
      BackgroundTimer.stopBackgroundTimer();
      hideFloatingBubble();
      setBubbleVisible(false);
      }
      
    } catch (err) {
      console.log("Error showing bubble:", err);
      Alert.alert("Error", "Unable to display floating bubble. Please check permissions.");
      backgroundTimerRunning.current = false; // Reset if there’s an error
    }
  };

  const stopBackgroundTimer = async () => {
    if (backgroundTimerRunning.current) {
      BackgroundTimer.stopBackgroundTimer();
      hideFloatingBubble();
      setBubbleVisible(false);
      backgroundTimerRunning.current = false; // Reset the flag
      console.log("Background Timer Stopped and Floating Bubble Removed", timerRef);
    }
    // console.log('timerend', timer);
    
    // BackgroundTimer.stopBackgroundTimer();
    // setBubbleVisible(false);
    // setFinalTimer(timer); // Save final timer value
    const finalTimerValue = timerRef.current;
    try {
      const response = await axios.get("https://apilantavid.biz.id/v1/daftarharganonvoucher/alldata");
      const harga = response.data.data[0].harga;
      // const ins = timerRef
      const durationInMinutes = finalTimerValue / 60; // Use finalTimer for the calculation
      const totalCost = durationInMinutes * harga;
      const formattedTotalCost = totalCost.toLocaleString("id-ID", {
        style: "currency",
        currency: "IDR"
      });
      
      console.log("BODY", {
        namaPenelfon: "ALMUTAZAM-01",
        durasi: durationInMinutes,
        totalHarga: totalCost
      });
      
      await axios.post("https://apilantavid.biz.id/v1/nonvoucher/add", {
        namaPenelfon: "ALMUTAZAM-01",
        durasi: durationInMinutes,
        totalHarga: totalCost
      });
      
      if(durationInMinutes < 60) {
        alert('Panggilan anda GRATIS. Terima kasih sudah menggunakan layanan kami :)')
      } else {
        Alert.alert(
          "Durasi Telepon Anda",
          `Durasi telepon anda ${durationInMinutes.toFixed(2)} menit dengan total biaya ${formattedTotalCost}. Silahkan membayar di kasir, Terima kasih.`
        );
      }
     
    } catch (error) {
      console.error("Error fetching data or posting:", error.response);
      Alert.alert("Error", "Terjadi kesalahan saat mengambil atau mengirim data.");
    }


    hideFloatingBubble()
      .then(() => console.log("Floating Bubble Removed"))
      .catch((err) => console.log("Error hiding bubble:", err));
  };

  const showModal = () => setVisible(true);
  const hideModal = () => setVisible(false);

  const handleRedeemVoucher = async () => {
    // alert(`Voucher Code: ${voucherCode}`);
    await axios.get('https://apilantavid.biz.id/v1/voucher/alldata').then(async(res) => {

      const resVoch = res.data.data
      const filterVoch = resVoch.filter((e) => e.kode == voucherCode && e.status == "sold")

      if(filterVoch.length > 0) {
        console.log('ada', filterVoch);
        await axios.patch('https://apilantavid.biz.id/v1/voucher/update/' + filterVoch[0].id, {
          "status" : "used"
        }).then((res) => {
          console.log('response', res.data);
          setDataVoucher(filterVoch)
          setActiveVoucher(true)
          alert('Voucher Berhasil Digunakan')
          
        })
      } else {
        alert('Voucher tidak valid')
       
      }
        
      
    })
    hideModal();
  };

  const handleScanQR = () => {
    alert("QR Scan initiated!");
    
    hideModal();
  };

  return (
    <>
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Network Status</Text>
        <FontAwesomeIcon5
          name={networkStatus == 'wifi' ? 'wifi' : networkStatus == 'cellular' ? 'signal' : 'signal'}
          size={24}
          color={networkStatus == "none" ? 'red' : '#25D366'}
        />
      </View>


    {activeVoucher == true &&
    
    <View style={{width: '100%', height: 50, backgroundColor: '#25D366', marginBottom: 20}}>
 <Text style={[styles.title], {
  color: 'white',
  fontSize: 16,
  fontWeight: 'bold',
  textAlign: 'center', marginTop: 14
 }}>Voucher Durasi {dataVoucher[0].durasi/60} menit sedang aktif </Text>
    </View>
    }
      <Image source={IMGmutazam} style={styles.logo} />
      <Text style={styles.title}>LAYANAN TELEPON AL-MUTAZAM</Text>
      <Text style={styles.subtitle}>Masukkan Nomor Telepon</Text>
      <Text style={styles.phoneNumber}>{phoneNumber || 'Input Nomor'}</Text>

      <View style={styles.dialPad}>
        {['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'].map((digit) => (
          <TouchableOpacity key={digit} style={styles.digitButton} onPress={() => addDigit(digit)}>
            <Text style={styles.digitText}>{digit}</Text>
          </TouchableOpacity>
        ))}
        <TouchableOpacity style={styles.deleteButton} onPress={deleteLastDigit}>
          <Text style={styles.deleteText}>⌫</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.deleteButton, {
            backgroundColor: '#25D366',
            borderColor: 'white'
        }]} onPress={openWhatsApp}>
         <FontAwesomeIcon5 name="phone" size={18} color="white" />
        </TouchableOpacity>
        <TouchableOpacity style={[styles.deleteButton, {
            backgroundColor: 'white',
            borderColor: '#25D366'
        }]} onPress={showModal}>
        <FontAwesomeIcon5 name="ticket-alt" size={18} color="#25D366" />
        </TouchableOpacity>
      
      </View>

      {/* <TouchableOpacity style={styles.callButton} onPress={openWhatsApp}>
        <Text style={styles.buttonText}>PANGGIL</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.voucherButton}>
        <Text style={styles.voucherText}>Saya Punya Voucher</Text>
      </TouchableOpacity> */}

      {isBubbleVisible && (
        <View style={styles.timerBubble}>
          <Text style={styles.timerText}>{timer}s</Text>
        </View>
      )}
    </ScrollView>
      {/* Modal for Redeem Voucher */}
          <Modal visible={visible} onDismiss={hideModal} contentContainerStyle={styles.modalContainer}>
            <Text style={styles.modalTitle}>Redeem Voucher</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter voucher code"
              value={voucherCode}
              onChangeText={(text) => setVoucherCode(text)}
            />
            <Button mode="contained" onPress={handleRedeemVoucher} style={styles.modalButton}>
              Redeem Voucher
            </Button>
            <Button mode="outlined" onPress={handleScanQR} style={styles.modalButton}>
              Scan QR
            </Button>
          </Modal>
    
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    alignItems: 'center',
    backgroundColor: '#f0f0f5',
    paddingTop: 30,
    paddingHorizontal: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    paddingHorizontal: 10,
    paddingVertical: 15,
    backgroundColor: 'white',
    borderRadius: 8,
    marginBottom: 20,
    marginTop: -10
  },
  headerTitle: {
    fontSize: 18,
    color: 'black',
    fontWeight: 'bold',
  },
  logo: {
    width: 80,
    height: 80,
    marginVertical: 20,
    borderRadius: 20,
    borderWidth: 1,
    marginTop: -10,
    borderColor: '#ccc',
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 5,
  },
  subtitle: {
    fontSize: 16,
    color: '#888',
    marginBottom: 20,
  },
  phoneNumber: {
    fontSize: 28,
    color: '#333',
    fontWeight: 'bold',
    marginBottom: 10,
    paddingVertical: 10,
    paddingHorizontal: 15,
    backgroundColor: 'white',
    borderRadius: 8,
    textAlign: 'center',
  },
  dialPad: {
    width: '100%',
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  digitButton: {
    width: '30%',
    height: 60,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 12,
    marginVertical: 8,
    borderColor: '#ddd',
    borderWidth: 1,
    elevation: 1,
  },
  digitText: {
    fontSize: 22,
    color: '#333',
    fontWeight: '500',
  },
  deleteButton: {
    width: '30%',
    height: 60,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#ff6666',
    borderRadius: 12,
    marginVertical: 8,
    borderColor: '#dd4b4b',
    borderWidth: 1,
  },
  deleteText: {
    fontSize: 22,
    color: '#fff',
  },
  callButton: {
    width: '80%',
    height: 55,
    backgroundColor: '#25D366',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 12,
    marginVertical: 12,
    shadowColor: '#25D366',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 3,
  },
  buttonText: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '600',
  },
  voucherButton: {
    width: '80%',
    height: 50,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderColor: '#25D366',
    borderWidth: 1,
    borderRadius: 12,
    marginBottom: 20,
  },
  voucherText: {
    color: '#25D366',
    fontSize: 16,
    fontWeight: '500',
  },
  timerBubble: {
    position: 'absolute',
    top: 20,
    right: 20,
    backgroundColor: '#25D366',
    padding: 10,
    borderRadius: 30,
    width: 60,
    height: 60,
    justifyContent: 'center',
    alignItems: 'center',
  },
  timerText: {
    color: '#fff',
    fontSize: 18,
  },

  modalContainer: {
    backgroundColor: 'white',
    padding: 20,
    marginHorizontal: 20,
    borderRadius: 8,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 15,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 5,
    padding: 10,
    marginBottom: 15,
  },
  modalButton: {
    marginTop: 10,
  },
});

export default ScreenAfterScan;
