// import * as Clipboard from "expo-clipboard";

// To handle masked email
export const maskEmail = (email: any) => {
    if (!email || typeof email !== "string") return "Invalid email";

    const [localPart, domain] = email.split("@");
    if (!localPart || !domain) return "Invalid email";

    const maskedLocal =
        localPart.length > 3
            ? localPart.slice(0, 4) + "*".repeat(5)
            : localPart + "*";

    return `${maskedLocal}@${domain}`;
};

// To handle shorten wallet address
export const truncateWalletAddress = (address: string, startLength = 4, endLength = 4) => {
    if (!address || typeof address !== 'string') {
      return '';
    }
    
    // Handle non-0x prefixed addresses
    const prefix = address.startsWith('0x') ? '0x' : '';
    const cleanAddress = address.replace(/^0x/, '');
    
    // If address is too short to truncate, return as-is
    if (cleanAddress.length <= startLength + endLength) {
      return address;
    }
    
    const start = cleanAddress.substring(0, startLength);
    const end = cleanAddress.substring(cleanAddress.length - endLength);
    
    return `${prefix}${start}...${end}`;
  }

   // Copy address to clipboard
// export const copyToClipboard = async (item: any) => {
//     await Clipboard.setStringAsync(item);
// };