import type { Meta, StoryObj } from "@storybook/react-vite";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./Select";

const meta = {
  title: "Base/Select",
  component: Select,
  tags: ["autodocs"],
} satisfies Meta<typeof Select>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Province: Story = {
  render: function ProvinceSelect() {
    return (
      <Select defaultValue="zj">
        <SelectTrigger aria-label="省">
          <SelectValue placeholder="请选择" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="zj">浙江</SelectItem>
          <SelectItem value="js">江苏</SelectItem>
        </SelectContent>
      </Select>
    );
  },
};

export const Invalid: Story = {
  render: function InvalidSelect() {
    return (
      <Select>
        <SelectTrigger invalid aria-label="省">
          <SelectValue placeholder="请选择" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="hz">杭州</SelectItem>
        </SelectContent>
      </Select>
    );
  },
};

export const Disabled: Story = {
  render: function DisabledSelect() {
    return (
      <Select disabled>
        <SelectTrigger aria-label="省">
          <SelectValue placeholder="请选择" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="zj">浙江</SelectItem>
        </SelectContent>
      </Select>
    );
  },
};
