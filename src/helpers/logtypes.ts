interface LogTypeOptions {
  value: string;
  label: string;
  type: 'hex' | 'binary' | 'text';
  help?: string;
  multiInput?: boolean;
  multiOutput?: boolean;
}

/** Not a real type: the one detected from the input is used */
export const autoType = 'auto';

const LogTypeOptions: LogTypeOptions[] = [
  { value: 'H', label: 'UE Capability Info hexdump', type: 'hex' },
  {
    value: 'W',
    label: 'UE Capability Info from Wireshark',
    multiInput: true,
    type: 'text',
  },
  {
    value: 'N',
    label: 'UE Capability Info from NSG/Efira/Airscreen',
    type: 'text',
    multiInput: true,
  },
  {
    value: 'O',
    label: 'UE Capability Info from Osix',
    multiInput: true,
    type: 'text',
  },
  {
    value: 'QC',
    label: 'UE Capability Info from Qualcomm Tools',
    type: 'text',
    multiInput: true,
  },
  {
    value: 'T',
    label: 'UE Capability Info from TEMS',
    type: 'text',
    multiInput: true,
  },
  {
    value: 'A',
    label: 'UE Capability Info from Amarisoft',
    type: 'text',
    multiInput: true,
  },
  {
    value: 'QLTE',
    label: '0xB0CD - LTE RRC Supported CA Combos hexdump',
    type: 'hex',
    multiInput: true,
  },
  {
    value: 'QNR',
    label: '0xB826 - NR5G RRC Supported CA Combos hexdump',
    type: 'hex',
    multiInput: true,
  },
  {
    value: 'Q',
    label: '0xB0CD - LTE RRC Supported CA Combos (text)',
    type: 'text',
    multiInput: true,
  },
  {
    value: 'RF',
    label: 'Qct Modem Capabilities (LTE CA Combos)',
    type: 'text',
    multiInput: true,
  },
  {
    value: 'C',
    label: 'Qualcomm LTE Carrier policy',
    type: 'text',
    multiInput: true,
  },
  {
    value: 'CNR',
    label: 'Qualcomm NR Cap Prune',
    type: 'text',
    multiInput: true,
  },
  { value: 'E', label: '28874 nvitem binary', type: 'binary' },
  {
    value: 'M',
    label: 'Mediatek CA_COMB_INFO (text)',
    type: 'text',
    multiInput: true,
  },
  {
    value: 'MNR',
    label: 'Mediatek NR Trace Log (text)',
    type: 'text',
  },
  { value: 'SHLTE', label: 'Shannon LTE UE cap config', type: 'binary' },
  { value: 'SHNR', label: 'Shannon NR UE cap config', type: 'binary' },
  {
    value: 'NSG',
    label: 'Qtrun NSG/Airscreen Baseband Log (Json)',
    type: 'text',
    multiOutput: true,
  },
  {
    value: 'DLF',
    label: 'DLF Baseband Log',
    type: 'binary',
    multiOutput: true,
  },
  {
    value: 'QMDL',
    label: 'QMDL Baseband Log',
    type: 'binary',
    multiOutput: true,
  },
  {
    value: 'HDF',
    label: 'HDF Baseband Log',
    type: 'binary',
    multiOutput: true,
  },
  {
    value: 'SDM',
    label: 'SDM Baseband Log',
    type: 'binary',
    multiOutput: true,
  },
  { value: 'P', label: 'PCAP', type: 'binary', multiOutput: true },
];

/** Types of the stored logs, the others have more logs inside */
export const singleLogTypeOptions = LogTypeOptions.filter(
  (it) => !it.multiOutput,
);

export function getSupportedLogTypeOptions(supportedLogs: string[]) {
  if (supportedLogs.length > 0) {
    return LogTypeOptions.filter((it) => supportedLogs.includes(it.value));
  } else {
    const unsupLogs = ['SHLTE', 'DLF', 'QMDL', 'HDF', 'SDM', 'NSG'];
    return LogTypeOptions.filter((it) => !unsupLogs.includes(it.value));
  }
}

/** The first of the types that the server supports */
export function findSupportedType(types: string[], supportedLogs: string[]) {
  const options = getSupportedLogTypeOptions(supportedLogs);
  return types.find((type) => options.some((it) => it.value === type));
}

export function getLogTypeOption(value: string) {
  return LogTypeOptions.find((it) => it.value === value);
}

export function getLogTypeHelpFile(value: string) {
  switch (value) {
    case autoType:
      return 'Attach a file';
    case 'C':
      return 'Attach files containing LTE carrier policy combos';
    case 'CNR':
      return 'Attach files containing NR Cap prune combos';
    case 'E':
      return 'Attach an NVItem 28874';
    case 'Q':
      return 'Attach files containing 0xB0CD items as text';
    case 'QLTE':
      return 'Attach files containing 0xB0CD hexdumps';
    case 'QNR':
      return 'Attach files containing 0xB826 hexdumps';
    case 'M':
      return 'Attach files containing CA_COMB_INFO logs as text';
    case 'MNR':
      return 'Attach a file containing MediaTek NR trace messages as text';
    case 'H':
      return 'Attach a file containing the UE Capability Information or UE EUTRA Capability hexdump';
    case 'RF':
      return 'Attach a file containing CA COMBOS from Qct Modem Capabilities';
    case 'SHNR':
    case 'SHLTE':
      return 'Attach a Shannon UE cap config protobuf (.binarypb)';
    case 'P':
      return 'Attach a PCAP file (.pcap)';
    case 'DLF':
    case 'QMDL':
    case 'HDF':
    case 'SDM':
      return 'Attach a baseband log';
    case 'NSG':
      return 'Attach a baseband log (only JSON format is supported)';
    default:
      return 'Attach files representing a unique set of UE Capability Information';
  }
}

export function getLogTypeHelpTextArea(value: string) {
  if (value === autoType) return 'Or paste its content below';

  const option = getLogTypeOption(value);
  let help = '';

  switch (option?.type) {
    case 'hex':
    case 'binary':
      if (option?.multiInput) {
        help = 'Or paste their hexdumps below';
      } else {
        help = 'Or paste its hexdump below';
      }
      break;
    case 'text':
      if (option?.multiInput) {
        help = 'Or paste them below';
      } else {
        help = 'Or paste it below';
      }
  }

  return help;
}
