// The format of the searchable links. This file has no imports, copy it to build
// or parse links from another project:
//
//   https://<site>/library/advancedsearch/?filter=<base64url(deflate-raw(JSON of SearchLink))>
//
// - base64url without padding.
// - All the criteria must match, like the criteriaList of the server query.
// - A missing value is for a comparator that doesn't need it.
// - An unknown field, comparator or filter makes the whole link invalid.
// - Keep the fields compatible between versions, as the links can be shared.

export type SearchLink = Criteria[];

export type Criteria =
  | Criteria.bands
  | Criteria.combos
  | Criteria.number
  | Criteria.string
  | Criteria.strings;

export namespace Criteria {
  export interface bands {
    type: 'bands';
    field: FieldBandsDetails;
    comparator: Comparator;
    value?: IBandDetailsValue[] | null;
  }

  export interface combos {
    type: 'combos';
    field: FieldCombos;
    comparator: Comparator;
    value?: IComboValue[] | null;
  }

  export interface number {
    type: 'number';
    field: FieldNumber;
    comparator: Comparator;
    value: number;
  }

  export interface string {
    type: 'string';
    field: FieldString;
    comparator: Comparator;
    value?: string | null;
  }

  export interface strings {
    type: 'strings';
    field: FieldStrings;
    comparator: Comparator;
    value?: string[] | null;
  }
}

export type Comparator =
  | 'EQUALS'
  | 'NOT_EQUALS'
  | 'GREATER'
  | 'GREATER_OR_EQUAL'
  | 'LESS'
  | 'LESS_OR_EQUAL'
  | 'CONTAINS'
  | 'NOT_CONTAINS'
  | 'IS_EMPTY'
  | 'IS_NOT_EMPTY'
  | 'HAS_ANY'
  | 'HAS_ALL'
  | 'HAS_NONE';

export type FieldBandsDetails = 'LTE_BANDS' | 'NR_BANDS';

export type FieldCombos =
  'LTE_COMBOS' | 'NR_COMBOS' | 'ENDC_COMBOS' | 'NRDC_COMBOS';

export type FieldNumber = 'LTE_CATEGORY_DL' | 'LTE_CATEGORY_UL' | 'TIMESTAMP';

export type FieldString = 'DESCRIPTION' | 'LOG_TYPE';

export type FieldStrings = 'NSA_BANDS' | 'SA_BANDS' | 'LTE_ALT_TBS_IND';

export type PowerClass =
  'none' | 'pc1' | 'pc1dot5' | 'pc2' | 'pc3' | 'pc4' | 'pc5' | 'pc6' | 'pc7';

export type IBandDetailsValue = IBandDetailsValue.lte | IBandDetailsValue.nr;

export namespace IBandDetailsValue {
  export interface lte {
    type: 'lte';
    band: number;
    minMimoDl?: number;
    minPowerClass?: PowerClass;
  }

  export interface nr {
    type: 'nr';
    band: number;
    minMimoDl?: number;
    minMimoUl?: number;
    minPowerClass?: PowerClass;
    supportedBw?: number;
  }
}

export type IComboValue =
  IComboValue.filters | IComboValue.mrdc | IComboValue.simple;

export namespace IComboValue {
  export interface filters {
    type: 'filters';
    filters: IComboFilter[];
  }

  export interface mrdc {
    type: 'mrdc';
    dlMaster: IComponentValue[];
    ulMaster: IComponentValue[];
    dlSecondary: IComponentValue[];
    ulSecondary: IComponentValue[];
  }

  export interface simple {
    type: 'simple';
    dl: IComponentValue[];
    ul: IComponentValue[];
  }
}

export type IComboFilter =
  | IComboFilter.bcs
  | IComboFilter.carrierNumber
  | IComboFilter.combo
  | IComboFilter.components
  | IComboFilter.modulation
  | IComboFilter.scs
  | IComboFilter.totalNumber
  | IComboFilter.ulTxSwitch;

export namespace IComboFilter {
  export interface bcs {
    type: 'bcs';
    field: ComboFieldBcs;
    match: Comparator;
    value: string[];
  }

  export interface carrierNumber {
    type: 'carrierNumber';
    field: ComboFieldCarrierNumber;
    operator: Comparator;
    value: number;
    target?: CarrierTarget;
  }

  export interface combo {
    type: 'combo';
    value: IComboValue;
  }

  export interface components {
    type: 'components';
    components: ComponentFilter[];
  }

  export interface modulation {
    type: 'modulation';
    field: ComboFieldModulation;
    operator: Comparator;
    value: ModulationOrder;
  }

  export interface scs {
    type: 'scs';
    operator: Comparator;
    value: number;
  }

  export interface totalNumber {
    type: 'totalNumber';
    field: ComboFieldTotalNumber;
    operator: Comparator;
    value: number;
  }

  export interface ulTxSwitch {
    type: 'ulTxSwitch';
    minRelease?: number | null;
    mode?: UplinkTxSwitchMode | null;
    option?: UplinkTxSwitchOption | null;
    bands?: number[] | null;
  }
}

export type IComponentValue =
  | IComponentValue.lteDl
  | IComponentValue.lteUl
  | IComponentValue.nrDl
  | IComponentValue.nrUl;

export namespace IComponentValue {
  export interface lteDl {
    type: 'lteDl';
    band: number;
    minBwClass?: BwClass;
    minMimo?: number;
  }

  export interface lteUl {
    type: 'lteUl';
    band: number;
    minBwClass?: BwClass;
  }

  export interface nrDl {
    type: 'nrDl';
    band: number;
    minBwClass?: BwClass;
    minMimo?: number;
    minMaxBwPerCC?: number;
  }

  export interface nrUl {
    type: 'nrUl';
    band: number;
    minBwClass?: BwClass;
    minMimo?: number;
    minMaxBwPerCC?: number;
  }
}

export type BwClass = string;

export type ModulationOrder = 'none' | 'qam16' | 'qam64' | 'qam256' | 'qam1024';

export type UplinkTxSwitchOption = 'NONE' | 'SWITCHED_UL' | 'DUAL_UL' | 'BOTH';

export type UplinkTxSwitchMode = 'MODE_1T1T' | 'MODE_1T2T' | 'MODE_2T2T';

export type ComboFieldBcs = 'BCS' | 'BCS_LTE' | 'BCS_NR' | 'BCS_INTRA_ENDC';

export type ComboFieldCarrierNumber = 'DL_MIMO' | 'DL_BW' | 'UL_MIMO' | 'UL_BW';

export interface CarrierTarget {
  bands?: number[];
  match?: Comparator;
}

export type ComboFieldModulation = 'DL_MODULATION' | 'UL_MODULATION';

export type ComboFieldTotalNumber =
  | 'DL_TOTAL_BW'
  | 'DL_CARRIERS'
  | 'DL_STREAMS'
  | 'UL_TOTAL_BW'
  | 'UL_CARRIERS'
  | 'UL_STREAMS';

export interface ComponentFilter {
  band: number;
  nr: boolean;
  dl?: ComponentFilterDirection | null;
  ul?: ComponentFilterDirection | null;
}

export interface ComponentFilterDirection {
  bwClass?: string | null;
  minMimo?: number[];
  minBw?: number[];
}
