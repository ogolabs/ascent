import icons from "@/constants/icons";
import { LogoutModalProps } from "@/types/interfaces";
import { Image, TouchableOpacity } from "react-native";
import { Modal, Text, View } from "react-native";

const LogoutModal: React.FC<LogoutModalProps> = ({
  visible,
  onClose,
  onConfirm,
}) => {
  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="fade"
      onRequestClose={onClose}
    >
      <View className="flex-1 bg-primary justify-center items-center px-6">
        <View className="bg-[#EFEDCE1A] rounded-3xl px-6 py-12 w-full max-w-sm">
          {/* Lock Icon */}
          <View className="items-center mb-6">
            <Image source={icons.padlock} />
                        
            <Text className="text-white text-xl font-p_semibold_600 text-center my-5">
              Log Out of Wallet
            </Text>
                        
            <Text className="text-grey-100 text-center text-xs font-p_regular_400 leading-5">
              Are you sure you want to log out? Your wallet is safe and can be accessed anytime by re-authenticating.
            </Text>
          </View>
          
          {/* Buttons */}
          <TouchableOpacity
            onPress={onConfirm}
            className="rounded-xl py-4 px-4 mt-5 mb-3"
            style={{ backgroundColor: '#E53E3E' }}
          >
            <Text className="text-white font-medium text-center text-base">
              Logout
            </Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            onPress={onClose}
            className="border border-grey-100 bg-transparent rounded-xl py-4 px-4"
          >
            <Text className="text-white font-medium text-center text-base">
              Cancel
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

export default LogoutModal;