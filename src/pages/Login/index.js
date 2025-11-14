import NetInfo from '@react-native-community/netinfo';
import axios from 'axios';
import React, { useEffect, useRef, useState } from 'react';
import { 
  ActivityIndicator, 
  Alert, 
  AppState,
  BackHandler, 
  DeviceEventEmitter, 
  Image, 
  Linking, 
  NativeModules,
  Platform,
  ScrollView, 
  StyleSheet, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  View 
} from 'react-native';
import BackgroundTimer from 'react-native-background-timer';
import DeviceInfo from 'react-native-device-info';
import { Button, Modal, Portal } from 'react-native-paper';
import FontAwesomeIcon5 from 'react-native-vector-icons/FontAwesome5';
import IMGmutazam from '../../assets/almutazam.jpeg';
import { openApp } from '../../nativeModuls/AppLauncher';

const { FloatingBubbleModule } = NativeModules;

const Login = ({ navigation, route }) => {
  const { datas } = route.params || {};
  
  // State variables
  const [phoneNumber, setPhoneNumber] = useState('');
  const [timer, setTimer] = useState(0);
  const [isBubbleVisible, setBubbleVisible] = useState(false);
  const [networkStatus, setNetworkStatus] = useState(null);
  const [modalDevice, setModalDevice] = useState(true);
  const [modalAdmin, setModalAdmin] = useState(false);
  const [deviceInfo, setDeviceInfo] = useState("");
  const [modalExit, setModalExit] = useState(false);
  const [exitCode, setExitCode] = useState('');
  const [visibleModalValidasi, setVisibleModalValidasi] = useState(false);
  const [voucherCode, setVoucherCode] = useState('');
  const [adminCode, setAdminCode] = useState('');
  const [idperangkat, setIdPerangkat] = useState('');
  const [loading, setLoading] = useState(false);
  const [visible, setVisible] = useState(false);
  const [activeVoucher, setActiveVoucher] = useState(false);
  const [dataVoucher, setDataVoucher] = useState([]);
  const [permissionError, setPermissionError] = useState(false);
  const [moduleAvailable, setModuleAvailable] = useState(false);
  
  // Android 14 specific states
  const [appState, setAppState] = useState(AppState.currentState);
  const [isAndroid14, setIsAndroid14] = useState(false);
  const [timerStartTime, setTimerStartTime] = useState(null);
  const [lastKnownTimer, setLastKnownTimer] = useState(0);

  // Refs
  const timerRef = useRef(0);
  const backgroundTimerRunning = useRef(false);
  const intervalRef = useRef(null);
  const appStateRef = useRef(AppState.currentState);

  // Check Android version
  useEffect(() => {
    const androidVersion = Platform.Version;
    const isA14 = Platform.OS === 'android' && androidVersion >= 34;
    setIsAndroid14(isA14);
    console.log('Android Version:', androidVersion, 'Is Android 14+:', isA14);
  }, []);

  // Check if native module is available
  const checkModuleAvailability = () => {
    if (FloatingBubbleModule) {
      console.log('FloatingBubbleModule is available');
      setModuleAvailable(true);
      return true;
    } else {
      console.log('FloatingBubbleModule is not available');
      setModuleAvailable(false);
      setPermissionError(true);
      return false;
    }
  };

  // Android 14 specific timer using setInterval instead of BackgroundTimer
  const startAndroid14Timer = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }

    const startTime = Date.now();
    setTimerStartTime(startTime);
    
    intervalRef.current = setInterval(() => {
      const elapsed = Math.floor((Date.now() - startTime) / 1000);
      timerRef.current = elapsed;
      setTimer(elapsed);
      setLastKnownTimer(elapsed);
      
      // Update bubble if available
      if (moduleAvailable && FloatingBubbleModule.updateBubbleText) {
        try {
          FloatingBubbleModule.updateBubbleText(formatTimer(elapsed));
        } catch (error) {
          console.log("Error updating bubble text:", error);
        }
      }
      
      // Check voucher limit
      if (activeVoucher && dataVoucher.length > 0 && elapsed >= dataVoucher[0].durasi) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
        if (moduleAvailable) {
          try {
            FloatingBubbleModule.hideFloatingBubble();
          } catch (error) {
            console.log("Error hiding floating bubble:", error);
          }
        }
        setBubbleVisible(false);
        setActiveVoucher(false);
        backgroundTimerRunning.current = false;
        Alert.alert("Informasi", "Durasi voucher anda sudah habis");
      }
    }, 1000);
    
    backgroundTimerRunning.current = true;
  };

  // Handle app state changes for Android 14
  const handleAppStateChange = (nextAppState) => {
    console.log('App state changed:', appStateRef.current, '->', nextAppState);
    
    if (isAndroid14 && backgroundTimerRunning.current) {
      if (appStateRef.current.match(/background/) && nextAppState === 'active') {
        console.log('App came to foreground, restoring bubble...');
        // App returned to foreground, restore bubble
        setTimeout(() => {
          restoreFloatingBubbleAndroid14();
        }, 500);
      }
    }
    
    appStateRef.current = nextAppState;
    setAppState(nextAppState);
  };

  // Restore floating bubble for Android 14
  const restoreFloatingBubbleAndroid14 = async () => {
    if (!moduleAvailable || !backgroundTimerRunning.current) return;
    
    try {
      console.log('Attempting to restore floating bubble...');
      await FloatingBubbleModule.showFloatingBubble(formatTimer(timerRef.current));
      setBubbleVisible(true);
      console.log('Floating bubble restored successfully');
    } catch (error) {
      console.log('Error restoring floating bubble:', error);
      // Retry after delay
      setTimeout(async () => {
        try {
          await FloatingBubbleModule.showFloatingBubble(formatTimer(timerRef.current));
          setBubbleVisible(true);
        } catch (retryError) {
          console.log('Retry restore failed:', retryError);
        }
      }, 2000);
    }
  };

  useEffect(() => {
    const isModuleAvailable = checkModuleAvailability();

    // Fetch device info
    const fetchDeviceInfo = async () => {
      try {
        const uniqueId = await DeviceInfo.getUniqueId();
        setDeviceInfo(uniqueId);
        
        try {
          const res = await axios.get('https://apilantavid.biz.id/v1/device/alldata');
          const respo = res.data.data;
          const filterRes = respo.filter((e) => e.deviceId == uniqueId);
          
          if (filterRes.length > 0) {
            setModalDevice(false);
          }
        } catch (error) {
          console.error('Error fetching device data:', error);
        }
      } catch (error) {
        console.error('Error getting device info:', error);
      }
    };

    fetchDeviceInfo();

    // Set up network listener
    const unsubscribe = NetInfo.addEventListener(state => {
      setNetworkStatus(state.type);
    });

    // Set up back button handler
    const backHandler = BackHandler.addEventListener('hardwareBackPress', () => {
      setModalExit(true);
      return true;
    });

    // Set up app state listener
    const appStateSubscription = AppState.addEventListener('change', handleAppStateChange);

    // Set up floating bubble permissions
    const setupFloatingBubble = async () => {
      if (!isModuleAvailable) {
        console.log('Native module not available, skipping floating bubble setup');
        return;
      }

      try {
        const hasPermission = await FloatingBubbleModule.hasPermission();
        if (!hasPermission) {
          if (isAndroid14) {
            Alert.alert(
              'Izin Diperlukan - Android 14',
              'Untuk Android 14, aplikasi memerlukan izin khusus "Display over other apps". Tanpa izin ini, floating bubble tidak akan muncul.',
              [
                {
                  text: 'Buka Pengaturan',
                  onPress: async () => {
                    try {
                      await FloatingBubbleModule.requestPermission();
                    } catch (error) {
                      console.log("Error requesting permission:", error);
                    }
                  }
                },
                { text: 'Nanti', style: 'cancel' }
              ]
            );
          } else {
            try {
              await FloatingBubbleModule.requestPermission();
              console.log("Overlay permission granted");
            } catch (error) {
              console.log("Overlay permission denied", error);
              setPermissionError(true);
            }
          }
        } else {
          console.log("Overlay permission already granted");
        }
      } catch (error) {
        console.log("Error in setupFloatingBubble:", error);
        setPermissionError(true);
      }
    };

    setupFloatingBubble();

    // Set up bubble event listeners
    let bubblePressListener, bubbleRemoveListener;
    
    if (isModuleAvailable) {
      bubblePressListener = DeviceEventEmitter.addListener(
        "floating-bubble-press", 
        () => {
          console.log("Bubble Pressed");
          openApp("com.lanvidtel");
          stopBackgroundTimer();
        }
      );
      
      bubbleRemoveListener = DeviceEventEmitter.addListener(
        "floating-bubble-remove", 
        () => {
          console.log("Bubble Removed");
          stopBackgroundTimer();
        }
      );
    }

    // Clean up
    return () => {
      backHandler.remove();
      appStateSubscription?.remove();
      if (bubblePressListener) bubblePressListener.remove();
      if (bubbleRemoveListener) bubbleRemoveListener.remove();
      
      if (isModuleAvailable) {
        try {
          FloatingBubbleModule.hideFloatingBubble();
        } catch (error) {
          console.log("Error hiding floating bubble:", error);
        }
      }
      
      // Clean up timers
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
      BackgroundTimer.stopBackgroundTimer();
      unsubscribe();
    };
  }, [isAndroid14]);

  const formatTimer = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const addDigit = (digit) => setPhoneNumber(prev => prev + digit);
  const deleteLastDigit = () => setPhoneNumber(prev => prev.slice(0, -1));

  const handleAdmin = () => {
    setModalAdmin(true);
  };

  const handleActivateDevice = async () => {
    if (adminCode == "9212") {
      try {
        const response = await axios.post('https://apilantavid.biz.id/v1/device/add', {
          deviceId: deviceInfo,
          name: 'WARTELALMUTAZAM',
          statusKoneksi: "true"
        });
        
        alert('Berhasil Aktivasi Perangkat!');
        setModalDevice(false);
        setModalAdmin(false);
      } catch (err) {
        console.log('Error activating device:', err.response);
        alert('Gagal aktivasi perangkat. Coba lagi nanti.');
      }
    } else {
      alert('Kode admin salah');
    }
  };

  const handleAdminCodeSubmit = () => {
    if (exitCode === '9212') {
      Alert.alert('Berhasil', 'Anda berhasil keluar.');
      BackHandler.exitApp();
    } else {
      Alert.alert('Error', 'Kode admin salah.');
    }
    setModalExit(false);
  };

  // Modified openWhatsApp for Android 14
  const openWhatsApp = async () => {
    if (!moduleAvailable) {
      Alert.alert(
        'Fitur Tidak Tersedia',
        'Modul floating bubble tidak tersedia. Timer akan berjalan tanpa floating bubble.',
        [
          { 
            text: 'Lanjutkan', 
            onPress: () => proceedWithCall()
          },
          { text: 'Batal' }
        ]
      );
      return;
    }

    if (permissionError && moduleAvailable) {
      Alert.alert(
        'Izin Dibutuhkan',
        isAndroid14 
          ? 'Android 14 memerlukan izin khusus "Display over other apps". Harap aktifkan di Pengaturan > Aplikasi > Izin Khusus.'
          : 'Aplikasi memerlukan izin overlay untuk menampilkan timer.',
        [
          { 
            text: 'Coba Lagi', 
            onPress: async () => {
              try {
                await FloatingBubbleModule.requestPermission();
                setPermissionError(false);
              } catch (error) {
                console.log("Error requesting permission:", error);
              }
            } 
          },
          { text: 'OK' }
        ]
      );
      return;
    }

    proceedWithCall();
  };

  const proceedWithCall = async () => {
    if (networkStatus == "none") {
      alert('Tidak ada Koneksi. Silahkan Hubungi Admin');
      return;
    }

    if (!phoneNumber || phoneNumber.length < 5) {
      Alert.alert('Error', 'Silakan masukkan nomor telepon yang valid');
      return;
    }

    const formattedPhoneNumber = phoneNumber.startsWith('0') 
      ? `62${phoneNumber.slice(1)}` 
      : phoneNumber;
    
    const whatsappUrl = `https://wa.me/${formattedPhoneNumber}`;
    
    try {
      if (isAndroid14) {
        // Android 14: Start everything BEFORE opening WhatsApp
        console.log('Android 14 detected, starting timer first...');
        
        // Start timer immediately
        await startBackgroundTimer();
        
        // Small delay to ensure everything is set up
        setTimeout(async () => {
          try {
            console.log('Opening WhatsApp...');
            await Linking.openURL(whatsappUrl);
          } catch (err) {
            console.error('Error opening WhatsApp:', err);
            Alert.alert('Error', 'Gagal membuka WhatsApp.');
            stopBackgroundTimer();
          }
        }, 1000);
      } else {
        // Original behavior for older Android
        const supported = await Linking.canOpenURL(whatsappUrl);
        if (supported) {
          await Linking.openURL(whatsappUrl);
          startBackgroundTimer();
        } else {
          Alert.alert('Error', 'WhatsApp tidak terpasang.');
        }
      }
    } catch (err) {
      console.error('Error in proceedWithCall:', err);
      Alert.alert('Error', 'Gagal membuka WhatsApp.');
    }
  };

  const startBackgroundTimer = async () => {
    if (backgroundTimerRunning.current) {
      console.log("Timer is already running");
      return;
    }

    try {
      console.log('Starting background timer...');
      setBubbleVisible(true);
      setTimer(0);
      timerRef.current = 0;

      // Show floating bubble
      if (moduleAvailable) {
        try {
          console.log('Showing floating bubble...');
          await FloatingBubbleModule.showFloatingBubble(formatTimer(0));
          console.log("Floating Bubble shown successfully");
        } catch (error) {
          console.log("Error showing floating bubble:", error);
          
          // For Android 14, try again after delay
          if (isAndroid14) {
            setTimeout(async () => {
              try {
                await FloatingBubbleModule.showFloatingBubble(formatTimer(0));
                console.log("Floating Bubble retry successful");
              } catch (retryError) {
                console.log("Floating Bubble retry failed:", retryError);
              }
            }, 2000);
          }
        }
      }

      // Use different timer strategy based on Android version
      if (isAndroid14) {
        console.log('Using Android 14 timer strategy');
        startAndroid14Timer();
      } else {
        console.log('Using standard BackgroundTimer');
        backgroundTimerRunning.current = true;
        
        BackgroundTimer.runBackgroundTimer(() => {
          timerRef.current += 1;
          setTimer(timerRef.current);
          
          if (moduleAvailable) {
            try {
              FloatingBubbleModule.updateBubbleText(formatTimer(timerRef.current));
            } catch (error) {
              console.log("Error updating bubble text:", error);
            }
          }
          
          if (activeVoucher && dataVoucher.length > 0 && timerRef.current >= dataVoucher[0].durasi) {
            BackgroundTimer.stopBackgroundTimer();
            if (moduleAvailable) {
              try {
                FloatingBubbleModule.hideFloatingBubble();
              } catch (error) {
                console.log("Error hiding floating bubble:", error);
              }
            }
            setBubbleVisible(false);
            setActiveVoucher(false);
            Alert.alert("Informasi", "Durasi voucher anda sudah habis");
            backgroundTimerRunning.current = false;
          }
        }, 1000);
      }
    } catch (err) {
      console.log("Error in startBackgroundTimer:", err);
      backgroundTimerRunning.current = false;
      Alert.alert("Error", "Tidak dapat memulai timer.");
    }
  };

  const stopBackgroundTimer = async () => {
    try {
      console.log('Stopping background timer...');
      
      // Stop appropriate timer
      if (isAndroid14 && intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      } else {
        BackgroundTimer.stopBackgroundTimer();
      }
      
      // Hide bubble
      if (moduleAvailable) {
        try {
          await FloatingBubbleModule.hideFloatingBubble();
        } catch (error) {
          console.log("Error hiding floating bubble:", error);
        }
      }
      
      backgroundTimerRunning.current = false;
      setBubbleVisible(false);
      console.log("Timer dihentikan pada detik:", timerRef.current);

      setVisibleModalValidasi(true);
    } catch (error) {
      console.error("Error saat menghentikan timer:", error);
      Alert.alert("Error", "Terjadi kesalahan saat menghentikan timer.");
    }
  };

  const handleSave = async () => {
    try {
      setVisibleModalValidasi(false);
      const finalTimerValue = timerRef.current;
      
      const response = await axios.get("https://apilantavid.biz.id/v1/daftarharganonvoucher/alldata");
      const harga = response.data.data[0].harga;
      const durationInMinutes = Math.ceil(finalTimerValue / 60);
      const totalCost = durationInMinutes * harga;

      const formattedTotalCost = totalCost.toLocaleString("id-ID", {
        style: "currency",
        currency: "IDR",
      });

      await axios.post("https://apilantavid.biz.id/v1/nonvoucher/add", {
        namaPenelfon: "ALMUTAZAM-01",
        deviceId: deviceInfo,
        durasi: finalTimerValue,
        totalHarga: totalCost,
      });

      Alert.alert(
        "Durasi Telepon Anda",
        `Durasi telepon: ${durationInMinutes} menit\nBiaya: ${formattedTotalCost}\nSilahkan membayar di kasir. Terima kasih.`
      );
    } catch (error) {
      console.error("Error saat menyimpan data:", error);
      Alert.alert("Error", "Gagal menyimpan data. Silakan hubungi admin.");
    }
  };

  const showModal = () => setVisible(true);
  const hideModal = () => setVisible(false);
  const hideModalVisi = () => setVisibleModalValidasi(false);

  const handleRedeemVoucher = async () => {
    if (!voucherCode.trim()) {
      Alert.alert('Error', 'Silakan masukkan kode voucher');
      return;
    }

    setLoading(true);

    try {
      const res = await axios.get('https://apilantavid.biz.id/v1/voucher/alldata');
      const resVoch = res.data.data;
      const filterVoch = resVoch.filter((e) => e.kode == voucherCode && e.status == "sold");

      if (filterVoch.length > 0) {
        await axios.patch('https://apilantavid.biz.id/v1/voucher/update/' + filterVoch[0].id, {
          "status": "used",
          "deviceId": deviceInfo
        });
        
        setDataVoucher(filterVoch);
        setActiveVoucher(true);
        alert('Voucher Berhasil Digunakan');
      } else {
        alert('Voucher tidak valid');
      }
    } catch (error) {
      console.error('Error redeeming voucher:', error);
      alert('Terjadi kesalahan. Silakan coba lagi.');
    } finally {
      setLoading(false);
      hideModal();
    }
  };

  const handleScanQR = () => {
    navigation.push('Cameras');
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

        {/* {isAndroid14 && (
          <View style={styles.android14Notice}>
            <Text style={styles.android14Text}>
              📱 Android 14 terdeteksi. Pastikan izin "Display over other apps" diaktifkan untuk floating bubble.
            </Text>
          </View>
        )} */}

        {(permissionError || !moduleAvailable) && (
          <View style={styles.warningBox}>
            <Text style={styles.warningText}>
              {!moduleAvailable 
                ? 'Modul floating bubble tidak tersedia. Timer akan tetap berjalan.'
                : 'Izin overlay diperlukan untuk fitur timer. Harap berikan izin di pengaturan.'
              }
            </Text>
            {moduleAvailable && (
              <TouchableOpacity 
                style={styles.warningButton}
                onPress={async () => {
                  try {
                    await FloatingBubbleModule.requestPermission();
                    setPermissionError(false);
                  } catch (error) {
                    console.log("Error requesting permission:", error);
                  }
                }}
              >
                <Text style={styles.warningButtonText}>Minta Izin</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {activeVoucher && (
          <View style={styles.voucherActiveBar}>
            <Text style={styles.voucherActiveText}>
              Voucher Durasi {dataVoucher[0].durasi/60} menit sedang aktif
            </Text>
          </View>
        )}

        {isBubbleVisible && (
          <View style={styles.timerDisplay}>
            <Text style={styles.timerText}>Timer Aktif: {formatTimer(timer)}</Text>
            <Text style={styles.timerSubtext}>
              {isAndroid14 ? 'Mode: Android 14 Compatible' : 'Mode: Standard'}
            </Text>
            <TouchableOpacity 
              style={styles.stopButton}
              onPress={stopBackgroundTimer}
            >
              <Text style={styles.stopButtonText}>Selesai</Text>
            </TouchableOpacity>
          </View>
        )}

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
          <TouchableOpacity 
            style={[styles.deleteButton, {
              backgroundColor: '#25D366',
              borderColor: 'white'
            }]} 
            onPress={openWhatsApp}
          >
            <FontAwesomeIcon5 name="phone" size={18} color="white" />
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.deleteButton, {
              backgroundColor: 'white',
              borderColor: '#25D366'
            }]} 
            onPress={showModal}
          >
            <FontAwesomeIcon5 name="ticket-alt" size={18} color="#25D366" />
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[styles.deleteButton, {
              backgroundColor: 'white',
              borderColor: '#25D366',
              alignItems: 'center',
              marginLeft: 120
            }]} 
            onPress={() => setModalExit(true)}
          >
            <FontAwesomeIcon5 name="arrow-left" size={18} color="#25D366" />
          </TouchableOpacity>
        </View>
      </ScrollView>
      
      {/* Rest of modals remain the same */}
      <Modal visible={visible} onDismiss={hideModal} contentContainerStyle={styles.modalContainer}>
        <Text style={styles.modalTitle}>Redeem Voucher</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter voucher code"
          value={voucherCode}
          onChangeText={(text) => setVoucherCode(text)}
        />
        {loading ? (
          <ActivityIndicator size="large" color="black" />
        ) : (
          <>
            <Button mode="contained" onPress={handleRedeemVoucher} style={styles.modalButton}>
              Redeem Voucher
            </Button>
            <Button mode="outlined" onPress={handleScanQR} style={styles.modalButton}>
              Scan QR
            </Button>
          </>
        )}
      </Modal>

      <Modal visible={modalDevice} onDismiss={() => {}} contentContainerStyle={styles.modalContainer}>
        <Text style={[styles.modalTitle, {
          textAlign: 'center',
          color: 'black'
        }]}>PERANGKAT INI BELUM BISA DIGUNAKAN</Text>

        <Text style={[styles.modalTitle, {
          textAlign: 'center',
          color: 'grey',
          fontSize: 12
        }]}>Silahkan Menghubungi Admin</Text>
     
        <Button mode="outlined" onPress={handleAdmin} style={styles.modalButton}>
          Masuk Sebagai Admin
        </Button>
      </Modal>

      <Modal visible={modalAdmin} onDismiss={() => setModalAdmin(false)} contentContainerStyle={styles.modalContainer}>
        <Text style={styles.modalTitle}>Admin Authentication</Text>
        <TextInput
          style={styles.input}
          placeholder="Masukkan ID Perangkat Ini"
          value={idperangkat}
          keyboardType='numeric'
          onChangeText={(text) => setIdPerangkat(text)}
        />
        <TextInput
          style={styles.input}
          placeholder="Masukkan PIN"
          value={adminCode}
          keyboardType='numeric'
          secureTextEntry={true}
          onChangeText={(text) => setAdminCode(text)}
        />
        <Button mode="contained" onPress={handleActivateDevice} style={styles.modalButton}>
          Aktifkan Perangkat
        </Button>
        <Button mode="outlined" onPress={() => setModalAdmin(false)} style={styles.modalButton}>
          Batal
        </Button>
      </Modal>

      <Modal visible={visibleModalValidasi} onDismiss={hideModalVisi} contentContainerStyle={styles.modalContainer}>
        <Text style={{ marginBottom: 20 }}>Apakah Anda yakin ingin menghentikan panggilan?</Text>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Button mode="contained" onPress={handleSave}>
            Yakin
          </Button>
          <Button onPress={hideModalVisi}>Batal</Button>
        </View>
      </Modal>

      <Modal visible={modalExit} onDismiss={() => setModalExit(false)} contentContainerStyle={styles.modalContainer}>
        <Text style={styles.modalTitle}>Yakin ingin keluar App?</Text>

        <View style={styles.modalContent}>
          <TextInput
            style={styles.input}
            placeholder="Masukkan Kode Admin"
            value={exitCode}
            onChangeText={setExitCode}
            keyboardType="numeric"
            secureTextEntry={true}
          />

          <Button mode="contained" onPress={handleAdminCodeSubmit} style={styles.modalButton}>
            Konfirmasi
          </Button>
          <Button mode="outlined" onPress={() => setModalExit(false)} style={styles.modalButton}>
            Batal
          </Button>
        </View>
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
  android14Notice: {
    width: '100%',
    backgroundColor: '#E8F5E8',
    borderRadius: 8,
    padding: 15,
    marginBottom: 15,
    borderLeftWidth: 4,
    borderLeftColor: '#4CAF50',
  },
  android14Text: {
    color: '#2E7D32',
    fontSize: 14,
    textAlign: 'center',
    fontWeight: '500',
  },
  warningBox: {
    width: '100%',
    backgroundColor: '#FFEBEE',
    borderRadius: 8,
    padding: 15,
    marginBottom: 20,
    alignItems: 'center',
  },
  warningText: {
    color: '#D32F2F',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 10,
  },
  warningButton: {
    backgroundColor: '#D32F2F',
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 5,
  },
  warningButtonText: {
    color: 'white',
    fontWeight: 'bold',
  },
  voucherActiveBar: {
    width: '100%',
    height: 50,
    backgroundColor: '#25D366',
    marginBottom: 20,
    justifyContent: 'center',
    borderRadius: 5,
  },
  voucherActiveText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center'
  },
  timerDisplay: {
    width: '100%',
    backgroundColor: '#E3F2FD',
    padding: 15,
    borderRadius: 8,
    marginBottom: 20,
    alignItems: 'center',
  },
  timerText: {
    color: '#1976D2',
    fontSize: 18,
    fontWeight: 'bold',
  },
  timerSubtext: {
    color: '#1976D2',
    fontSize: 12,
    marginTop: 5,
    opacity: 0.8,
  },
  stopButton: {
    backgroundColor: 'red',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 16,
    width: '100%',
  },
  stopButtonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 16,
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
    width: '100%',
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
  modalContent: {
    width: '100%',
  }
});

export default Login;