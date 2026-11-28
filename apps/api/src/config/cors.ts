export const corsOptions = (webOrigin: string) => ({
  origin: [webOrigin],
  credentials: true,
  methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE'],
  allowedHeaders: [
    'Content-Type',
    'Authorization',
    'X-Auluniva-Client',
    'X-File-Name',
    'X-File-Purpose',
  ],
  exposedHeaders: ['Content-Disposition'],
  maxAge: 600,
});
