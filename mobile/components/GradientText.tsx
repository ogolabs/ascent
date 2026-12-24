import React from "react";
import { Text, TextStyle, StyleProp, ColorValue, ViewStyle } from "react-native";
import MaskedView from "@react-native-masked-view/masked-view";
import { LinearGradient } from "expo-linear-gradient";

interface MaskedViewCompatProps {
  style?: StyleProp<ViewStyle>;
  maskElement: React.ReactElement;
  children?: React.ReactNode;
}

const MaskedViewCompat =
  MaskedView as unknown as React.ComponentType<MaskedViewCompatProps>;

interface GradientTextProps extends React.ComponentProps<typeof Text> {
  colors: [ColorValue, ColorValue, ...ColorValue[]];
  style?: StyleProp<TextStyle>;
}

const GradientText: React.FC<GradientTextProps> = ({
  colors,
  style,
  ...props
}) => {
  const textStyle = style as TextStyle;

  return (
    <MaskedViewCompat
      style={{ flexDirection: "row" }}
      maskElement={<Text style={style}>{props.children}</Text>}
    >
      <LinearGradient
        colors={colors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={{
          flex: 1,
          height: textStyle?.fontSize ? textStyle.fontSize * 1.5 : undefined,
        }}
      >
        <Text {...props} style={[style, { opacity: 0 }]} />
      </LinearGradient>
    </MaskedViewCompat>
  );
};

export default GradientText;
