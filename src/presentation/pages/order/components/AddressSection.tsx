import type { Option } from "../../../../domain/order";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../../components/base";
import { PROVINCES } from "../constants";

type Props = {
  province: string;
  city: string;
  cityOptions: Option[];
  onProvince: (v: string) => void;
  onCity: (v: string) => void;
};

export function AddressSection({ province, city, cityOptions, onProvince, onCity }: Props) {
  return (
    <fieldset className="section">
      <legend>地址</legend>
      <label>
        省
        <Select
          value={province || undefined}
          onValueChange={function changeProvince(value) {
            onProvince(value);
          }}
        >
          <SelectTrigger aria-label="省">
            <SelectValue placeholder="请选择" />
          </SelectTrigger>
          <SelectContent>
            {PROVINCES.map(function renderProvince(p) {
              return (
                <SelectItem key={p.value} value={p.value}>
                  {p.label}
                </SelectItem>
              );
            })}
          </SelectContent>
        </Select>
      </label>
      <label>
        市
        <Select
          value={city || undefined}
          onValueChange={function changeCity(value) {
            onCity(value);
          }}
          disabled={!province}
        >
          <SelectTrigger aria-label="市" disabled={!province}>
            <SelectValue placeholder="请选择" />
          </SelectTrigger>
          <SelectContent>
            {cityOptions.map(function renderCity(c) {
              return (
                <SelectItem key={c.value} value={c.value}>
                  {c.label}
                </SelectItem>
              );
            })}
          </SelectContent>
        </Select>
      </label>
    </fieldset>
  );
}
