import type { Meta, StoryObj } from "@storybook/react-vite";
import { ScrollArea } from "./ScrollArea";
import { Text } from "./Text";

const meta = {
  title: "Base/ScrollArea",
  component: ScrollArea,
  tags: ["autodocs"],
} satisfies Meta<typeof ScrollArea>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Tall: Story = {
  render: function TallScrollArea() {
    return (
      <ScrollArea className="scroll-area--demo">
        {Array.from({ length: 20 }, function renderLine(_, index) {
          return (
            <Text as="p" key={index}>
              Line {index + 1}
            </Text>
          );
        })}
      </ScrollArea>
    );
  },
};
