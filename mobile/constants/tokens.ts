import { Token } from "@/types/interfaces";
import tokenIcons from "./tokenIcons";

 export const tokenDetails: Token[] = [
	{
		symbol: "ETN",
		name: "Electroneum",
		decimals: 18,
		address: null,
		icon: tokenIcons.ETN,
		value: "",
		amount: ""
	},
	{
		symbol: "eUSDT",
		name: "Wrapped USDT",
		decimals: 6,
		address: "0xD70B4b2e14cBA41fE011ea0c7021B6E64d960d87" as `0x${string}`,
		icon: tokenIcons.USDT,
		value: "",
		amount: ""
	},
	{
		symbol: "eUSDC",
		name: "Wrapped USDC",
		decimals: 6,
		address: "0x74d64C56926E3D758404600B4B6f3954F4216e51" as `0x${string}`,
		icon: tokenIcons.USDC,
		value: "",
		amount: ""
	},
  ];
  