export const metadata = {
  title: "Privacy - OutLand",
};

export default function Privacy() {
  return (
    <main>
      <div className="upload-card">
        <h2>Privacy Policy</h2>
        <p className="upload-sub">Last updated: December 2026</p>
        <div className="form-stack">
          <p>
            OutLand is a small app where friends share their hikes, walks and nature photos.
          </p>
          <p>
            <strong>What we collect:</strong> When you sign in with Google, we receive your name,
            email address and profile photo. We store these with the posts, photos, comments and
            likes you create.
          </p>
          <p>
            <strong>What we don't do:</strong> We never see or store your Google password. We don't
            sell or share your information with advertisers or other third parties.
          </p>
          <p>
            <strong>Removing your content:</strong> You can delete your own posts, photos, comments
            and likes at any time from the app. To ask for anything else to be removed, contact the
            app owner through the WhatsApp link in the footer.
          </p>
          <p>
            <strong>Contact:</strong> Elias Njeru, via the WhatsApp link in the footer.
          </p>
        </div>
      </div>
    </main>
  );
}