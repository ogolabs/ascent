import React, { FC } from "react";
import { usePrivy } from "@privy-io/expo";
import { Button } from "react-native";
import { router } from "expo-router";

const LogoutButton: FC = () => {
  const { logout } = usePrivy();

  return (
    <Button
      title="Log out"
      onPress={() => {
        logout();
        router.dismissTo("/(auth)/sign-in");
      }}
    />
  );
};

export default LogoutButton;
