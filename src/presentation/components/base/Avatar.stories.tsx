import type { Meta, StoryObj } from "@storybook/react-vite";
import { Avatar, AvatarFallback, AvatarImage } from "./Avatar";

const meta = {
  title: "Base/Avatar",
  component: Avatar,
  tags: ["autodocs"],
} satisfies Meta<typeof Avatar>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Fallback: Story = {
  render: function FallbackAvatar() {
    return (
      <Avatar>
        <AvatarFallback>AI</AvatarFallback>
      </Avatar>
    );
  },
};

export const WithImage: Story = {
  render: function ImageAvatar() {
    return (
      <Avatar>
        <AvatarImage src="https://github.com/shadcn.png" alt="shadcn" />
        <AvatarFallback>CN</AvatarFallback>
      </Avatar>
    );
  },
};
