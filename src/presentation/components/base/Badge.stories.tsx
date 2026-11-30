import type { Meta, StoryObj } from "@storybook/react-vite";
import { Badge } from "./Badge";

const meta = {
  title: "Base/Badge",
  component: Badge,
  tags: ["autodocs"],
  args: { children: "sample" },
} satisfies Meta<typeof Badge>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Secondary: Story = {
  args: { variant: "secondary", children: "chatflow" },
};

export const Outline: Story = {
  args: { variant: "outline", children: "live" },
};
