import type { Meta, StoryObj } from "@storybook/react-vite";
import { Separator } from "./Separator";
import { Text } from "./Text";

const meta = {
  title: "Base/Separator",
  component: Separator,
  tags: ["autodocs"],
} satisfies Meta<typeof Separator>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Horizontal: Story = {
  render: function HorizontalSeparator() {
    return (
      <div>
        <Text as="p">Above</Text>
        <Separator />
        <Text as="p">Below</Text>
      </div>
    );
  },
};
