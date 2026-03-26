import json
from channels.generic.websocket import AsyncWebsocketConsumer

class AlertConsumer(AsyncWebsocketConsumer):

    async def connect(self):
        self.user = self.scope["user"]

        if self.user.is_anonymous:
            await self.close()
        else:
            self.group_name = f"user_{self.user.id}"
            self.broadcast_group = "stock_prices_broadcast"

            # Join user-specific group for personal alerts
            await self.channel_layer.group_add(
                self.group_name,
                self.channel_name
            )

            # Join global broadcast group for live stock prices
            await self.channel_layer.group_add(
                self.broadcast_group,
                self.channel_name
            )

            await self.accept()

    async def disconnect(self, close_code):
        if hasattr(self, 'group_name'):
            await self.channel_layer.group_discard(
                self.group_name,
                self.channel_name
            )
        if hasattr(self, 'broadcast_group'):
            await self.channel_layer.group_discard(
                self.broadcast_group,
                self.channel_name
            )

    async def send_alert(self, event):
        await self.send(text_data=json.dumps(event["message"]))