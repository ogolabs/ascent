import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Alert,
  Modal,
  StatusBar,
  Dimensions,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { setSystemPromptActive } from '@/utils/appLockGuard';
import { parseRecipientQr } from '@/utils/qrParser';

interface QRCodeScannerProps {
  visible: boolean;
  onClose: () => void;
  onScanSuccess: (address: string) => void;
}

const { width, height } = Dimensions.get('window');
const scanAreaSize = width * 0.7;

const QRCodeScanner: React.FC<QRCodeScannerProps> = ({
  visible,
  onClose,
  onScanSuccess,
}) => {
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [flashOn, setFlashOn] = useState(false);

  const requestCameraPermission = useCallback(async () => {
    setSystemPromptActive(true);
    let granted = false;
    try {
      const res = await requestPermission();
      granted = res.granted;
    } finally {
      setSystemPromptActive(false);
    }
    if (!granted) {
      Alert.alert(
        'Camera Permission',
        'Camera permission is required to scan QR codes.',
        [{ text: 'OK' }]
      );
      onClose();
    }
  }, [requestPermission, onClose]);

  useEffect(() => {
    if (visible && !permission?.granted) {
      void requestCameraPermission();
    }
  }, [visible, permission, requestCameraPermission]);

  const handleBarcodeScanned = ({ data }: { type: string; data: string }) => {
    if (scanned) return;

    setScanned(true);

    const parsed = parseRecipientQr(data);
    if (parsed) {
      onScanSuccess(parsed.recipient);
      onClose();
    } else {
      Alert.alert(
        'Invalid QR Code',
        'Please scan a valid Electroneum address, EIP-681 payment QR, or Ascent @handle.',
        [
          {
            text: 'Scan Again',
            onPress: () => setScanned(false),
          },
          {
            text: 'Cancel',
            onPress: onClose,
          },
        ]
      );
    }
  };

  const toggleFlash = () => {
    setFlashOn(!flashOn);
  };

  if (!permission) {
    return null;
  }

  if (!permission.granted) {
    return (
      <Modal visible={visible} transparent animationType="fade">
        <BlurView intensity={100} tint="dark" style={{ flex: 1 }}>
          <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 }}>
            <Ionicons name="camera-outline" size={64} color="#5CC6FF" />
            <Text style={{ color: 'white', fontSize: 18, textAlign: 'center', marginTop: 20 }}>
              Camera Permission Required
            </Text>
            <Text style={{ color: '#A5A5A5', fontSize: 14, textAlign: 'center', marginTop: 10, marginBottom: 30 }}>
              Please grant camera permission to scan QR codes
            </Text>
            <TouchableOpacity
              onPress={requestCameraPermission}
              style={{
                backgroundColor: '#5CC6FF',
                paddingHorizontal: 30,
                paddingVertical: 12,
                borderRadius: 25,
                marginBottom: 15,
              }}
            >
              <Text style={{ color: 'white', fontSize: 16, fontWeight: '600' }}>
                Grant Permission
              </Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={onClose}>
              <Text style={{ color: '#A5A5A5', fontSize: 16 }}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </BlurView>
      </Modal>
    );
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onShow={() => setScanned(false)}
    >
      <StatusBar barStyle="light-content" />
      <View style={{ flex: 1, backgroundColor: 'black' }}>
        {/* Header */}
        <View style={{
          position: 'absolute',
          top: 50,
          left: 0,
          right: 0,
          zIndex: 1,
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          paddingHorizontal: 20,
        }}>
          <TouchableOpacity
            onPress={onClose}
            style={{
              backgroundColor: 'rgba(0,0,0,0.5)',
              borderRadius: 20,
              padding: 8,
            }}
          >
            <Ionicons name="close" size={24} color="white" />
          </TouchableOpacity>
          
          <Text style={{
            color: 'white',
            fontSize: 18,
            fontWeight: '600',
          }}>
            Scan QR Code
          </Text>
          
          <TouchableOpacity
            onPress={toggleFlash}
            style={{
              backgroundColor: 'rgba(0,0,0,0.5)',
              borderRadius: 20,
              padding: 8,
            }}
          >
            <Ionicons 
              name={flashOn ? "flash" : "flash-off"} 
              size={24} 
              color={flashOn ? "#FFD700" : "white"} 
            />
          </TouchableOpacity>
        </View>

        {/* Camera */}
        <CameraView
          style={{ flex: 1 }}
          facing="back"
          onBarcodeScanned={handleBarcodeScanned}
          enableTorch={flashOn}
        >
          {/* Scan Area Overlay */}
          <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
            {/* Dark overlay with transparent center */}
            <View style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
            }}>
              {/* Top overlay */}
              <View style={{
                height: (height - scanAreaSize) / 2,
                backgroundColor: 'rgba(0,0,0,0.7)',
              }} />
              
              <View style={{ flexDirection: 'row', height: scanAreaSize }}>
                {/* Left overlay */}
                <View style={{
                  width: (width - scanAreaSize) / 2,
                  backgroundColor: 'rgba(0,0,0,0.7)',
                }} />
                
                {/* Transparent center - scan area */}
                <View style={{ width: scanAreaSize }} />
                
                {/* Right overlay */}
                <View style={{
                  width: (width - scanAreaSize) / 2,
                  backgroundColor: 'rgba(0,0,0,0.7)',
                }} />
              </View>
              
              {/* Bottom overlay */}
              <View style={{
                flex: 1,
                backgroundColor: 'rgba(0,0,0,0.7)',
              }} />
            </View>

            {/* Scan frame */}
            <View style={{
              width: scanAreaSize,
              height: scanAreaSize,
              borderWidth: 2,
              borderColor: '#5CC6FF',
              borderRadius: 20,
              position: 'relative',
            }}>
              {/* Corner indicators */}
              <View style={{
                position: 'absolute',
                top: -2,
                left: -2,
                width: 30,
                height: 30,
                borderTopWidth: 4,
                borderLeftWidth: 4,
                borderColor: '#5CC6FF',
                borderTopLeftRadius: 20,
              }} />
              <View style={{
                position: 'absolute',
                top: -2,
                right: -2,
                width: 30,
                height: 30,
                borderTopWidth: 4,
                borderRightWidth: 4,
                borderColor: '#5CC6FF',
                borderTopRightRadius: 20,
              }} />
              <View style={{
                position: 'absolute',
                bottom: -2,
                left: -2,
                width: 30,
                height: 30,
                borderBottomWidth: 4,
                borderLeftWidth: 4,
                borderColor: '#5CC6FF',
                borderBottomLeftRadius: 20,
              }} />
              <View style={{
                position: 'absolute',
                bottom: -2,
                right: -2,
                width: 30,
                height: 30,
                borderBottomWidth: 4,
                borderRightWidth: 4,
                borderColor: '#5CC6FF',
                borderBottomRightRadius: 20,
              }} />
            </View>
          </View>
        </CameraView>

        {/* Instructions */}
        <View style={{
          position: 'absolute',
          bottom: 100,
          left: 20,
          right: 20,
          alignItems: 'center',
        }}>
          <Text style={{
            color: 'white',
            fontSize: 16,
            textAlign: 'center',
            marginBottom: 10,
          }}>
            Position the QR code within the frame
          </Text>
          <Text style={{
            color: '#A5A5A5',
            fontSize: 14,
            textAlign: 'center',
          }}>
            Make sure the QR code contains a valid Electroneum wallet address
          </Text>
        </View>
      </View>
    </Modal>
  );
};

export default QRCodeScanner;